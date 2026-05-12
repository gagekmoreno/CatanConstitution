-- Catan House Rules - Supabase Schema
-- Run this in your Supabase SQL Editor after enabling pgcrypto extension

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- Tables
-- ============================================================

CREATE TABLE games (
  id TEXT PRIMARY KEY,
  passphrase_hash TEXT NOT NULL,
  host_name TEXT NOT NULL,
  phase TEXT NOT NULL DEFAULT 'lobby' CHECK (phase IN ('lobby', 'submit', 'vote', 'veto', 'results')),
  num_winners INTEGER NOT NULL DEFAULT 1 CHECK (num_winners >= 1),
  voting_method TEXT NOT NULL DEFAULT 'ranked' CHECK (voting_method IN ('ranked', 'fptp', 'approval', 'score')),
  max_submissions INTEGER NOT NULL DEFAULT 1 CHECK (max_submissions >= 0),
  vetoed_rule_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  is_host BOOLEAN NOT NULL DEFAULT false,
  submission_count INTEGER NOT NULL DEFAULT 0,
  vote_count INTEGER NOT NULL DEFAULT 0,
  bonus_votes INTEGER NOT NULL DEFAULT 0,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (game_id, display_name)
);

CREATE TABLE rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id TEXT NOT NULL REFERENCES games(id) ON DELETE CASCADE,
  method TEXT NOT NULL CHECK (method IN ('ranked', 'fptp', 'approval', 'score')),
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- Row Level Security
-- ============================================================

ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- Grant SELECT to anon role (RLS policies control which rows are visible)
GRANT SELECT ON games TO anon;
GRANT SELECT ON players TO anon;
GRANT SELECT ON rules TO anon;
GRANT SELECT ON votes TO anon;

-- Games: anyone can read (needed to check if game exists, get phase)
CREATE POLICY "games_select" ON games FOR SELECT TO anon USING (true);

-- Players: anyone can read (needed for lobby display)
CREATE POLICY "players_select" ON players FOR SELECT TO anon USING (true);

-- Rules: only visible during vote or results phase
CREATE POLICY "rules_select" ON rules FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM games
      WHERE games.id = rules.game_id
      AND games.phase IN ('vote', 'veto', 'results')
    )
  );

-- Votes: only visible during results phase
CREATE POLICY "votes_select" ON votes FOR SELECT TO anon
  USING (
    EXISTS (
      SELECT 1 FROM games
      WHERE games.id = votes.game_id
      AND games.phase IN ('veto', 'results')
    )
  );

-- ============================================================
-- RPC Functions (SECURITY DEFINER - bypass RLS)
-- ============================================================

-- Create a new game
CREATE OR REPLACE FUNCTION create_game(
  p_game_id TEXT,
  p_passphrase TEXT,
  p_host_name TEXT,
  p_num_winners INTEGER DEFAULT 1,
  p_voting_method TEXT DEFAULT 'ranked',
  p_max_submissions INTEGER DEFAULT 1
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_player_id UUID;
BEGIN
  INSERT INTO games (id, passphrase_hash, host_name, num_winners, voting_method, max_submissions)
  VALUES (
    p_game_id,
    crypt(p_passphrase, gen_salt('bf')),
    p_host_name,
    p_num_winners,
    p_voting_method,
    p_max_submissions
  );

  INSERT INTO players (game_id, display_name, is_host)
  VALUES (p_game_id, p_host_name, true)
  RETURNING id INTO v_player_id;

  RETURN json_build_object('player_id', v_player_id, 'game_id', p_game_id);
END;
$$;

-- Join an existing game
CREATE OR REPLACE FUNCTION join_game(
  p_game_id TEXT,
  p_passphrase TEXT,
  p_display_name TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_game games%ROWTYPE;
  v_player_count INTEGER;
  v_player_id UUID;
BEGIN
  SELECT * INTO v_game FROM games WHERE id = p_game_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Game not found';
  END IF;

  IF v_game.passphrase_hash != crypt(p_passphrase, v_game.passphrase_hash) THEN
    RAISE EXCEPTION 'Invalid passphrase';
  END IF;

  IF v_game.phase != 'lobby' THEN
    RAISE EXCEPTION 'Game is no longer accepting players';
  END IF;

  SELECT COUNT(*) INTO v_player_count FROM players WHERE game_id = p_game_id;
  IF v_player_count >= 6 THEN
    RAISE EXCEPTION 'Game is full';
  END IF;

  INSERT INTO players (game_id, display_name, is_host)
  VALUES (p_game_id, p_display_name, false)
  RETURNING id INTO v_player_id;

  RETURN json_build_object('player_id', v_player_id, 'game_id', p_game_id);
END;
$$;

-- Rejoin a game (returns existing player if name matches)
CREATE OR REPLACE FUNCTION rejoin_game(
  p_game_id TEXT,
  p_passphrase TEXT,
  p_display_name TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_game games%ROWTYPE;
  v_player players%ROWTYPE;
BEGIN
  SELECT * INTO v_game FROM games WHERE id = p_game_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Game not found';
  END IF;

  IF v_game.passphrase_hash != crypt(p_passphrase, v_game.passphrase_hash) THEN
    RAISE EXCEPTION 'Invalid passphrase';
  END IF;

  SELECT * INTO v_player FROM players
  WHERE game_id = p_game_id AND display_name = p_display_name;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found in this game';
  END IF;

  RETURN json_build_object('player_id', v_player.id, 'game_id', p_game_id);
END;
$$;

-- Advance game phase (host only)
CREATE OR REPLACE FUNCTION advance_phase(
  p_game_id TEXT,
  p_passphrase TEXT,
  p_player_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_game games%ROWTYPE;
  v_player players%ROWTYPE;
  v_player_count INTEGER;
  v_new_phase TEXT;
  v_has_vetoer BOOLEAN;
BEGIN
  SELECT * INTO v_game FROM games WHERE id = p_game_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Game not found';
  END IF;

  IF v_game.passphrase_hash != crypt(p_passphrase, v_game.passphrase_hash) THEN
    RAISE EXCEPTION 'Invalid passphrase';
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id AND game_id = p_game_id;
  IF NOT FOUND OR NOT v_player.is_host THEN
    RAISE EXCEPTION 'Only the host can advance the game phase';
  END IF;

  SELECT COUNT(*) INTO v_player_count FROM players WHERE game_id = p_game_id;

  IF v_game.phase = 'lobby' THEN
    IF v_player_count < 2 THEN
      RAISE EXCEPTION 'Need at least 2 players to start';
    END IF;
    v_new_phase := 'submit';

  ELSIF v_game.phase = 'submit' THEN
    IF EXISTS(SELECT 1 FROM players WHERE game_id = p_game_id AND submission_count = 0) THEN
      RAISE EXCEPTION 'Not all players have submitted their rules';
    END IF;
    v_new_phase := 'vote';

  ELSIF v_game.phase = 'vote' THEN
    IF EXISTS(SELECT 1 FROM players WHERE game_id = p_game_id AND vote_count < 1) THEN
      RAISE EXCEPTION 'Not all players have voted';
    END IF;
    SELECT EXISTS(SELECT 1 FROM players WHERE game_id = p_game_id AND bonus_votes > 0)
      INTO v_has_vetoer;
    v_new_phase := CASE WHEN v_has_vetoer THEN 'veto' ELSE 'results' END;

  ELSIF v_game.phase = 'veto' THEN
    v_new_phase := 'results';

  ELSE
    RAISE EXCEPTION 'Game is already in results phase';
  END IF;

  UPDATE games SET phase = v_new_phase WHERE id = p_game_id;

  RETURN json_build_object('phase', v_new_phase);
END;
$$;

-- Submit a rule (anonymous - no player_id stored in rules table)
CREATE OR REPLACE FUNCTION submit_rule(
  p_game_id TEXT,
  p_passphrase TEXT,
  p_player_id UUID,
  p_title TEXT,
  p_description TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_game games%ROWTYPE;
  v_player players%ROWTYPE;
  v_rule_id UUID;
BEGIN
  SELECT * INTO v_game FROM games WHERE id = p_game_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Game not found';
  END IF;

  IF v_game.passphrase_hash != crypt(p_passphrase, v_game.passphrase_hash) THEN
    RAISE EXCEPTION 'Invalid passphrase';
  END IF;

  IF v_game.phase != 'submit' THEN
    RAISE EXCEPTION 'Game is not in submission phase';
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id AND game_id = p_game_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF v_game.max_submissions > 0 AND v_player.submission_count >= v_game.max_submissions THEN
    RAISE EXCEPTION 'You have reached the submission limit';
  END IF;

  INSERT INTO rules (game_id, title, description)
  VALUES (p_game_id, p_title, p_description)
  RETURNING id INTO v_rule_id;

  UPDATE players SET submission_count = submission_count + 1 WHERE id = p_player_id;

  RETURN json_build_object('rule_id', v_rule_id);
END;
$$;

-- Cast a vote (anonymous - no player_id stored in votes table)
CREATE OR REPLACE FUNCTION cast_vote(
  p_game_id TEXT,
  p_passphrase TEXT,
  p_player_id UUID,
  p_vote_data JSONB
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_game games%ROWTYPE;
  v_player players%ROWTYPE;
  v_vote_id UUID;
BEGIN
  SELECT * INTO v_game FROM games WHERE id = p_game_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Game not found';
  END IF;

  IF v_game.passphrase_hash != crypt(p_passphrase, v_game.passphrase_hash) THEN
    RAISE EXCEPTION 'Invalid passphrase';
  END IF;

  IF v_game.phase != 'vote' THEN
    RAISE EXCEPTION 'Game is not in voting phase';
  END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id AND game_id = p_game_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF v_player.vote_count >= 1 THEN
    RAISE EXCEPTION 'You have already voted';
  END IF;

  INSERT INTO votes (game_id, method, data)
  VALUES (p_game_id, v_game.voting_method, p_vote_data)
  RETURNING id INTO v_vote_id;

  UPDATE players SET vote_count = vote_count + 1 WHERE id = p_player_id;

  RETURN json_build_object('vote_id', v_vote_id);
END;
$$;

-- Veto a rule (previous winner only, veto phase — auto-advances to results)
CREATE OR REPLACE FUNCTION veto_rule(
  p_game_id TEXT,
  p_passphrase TEXT,
  p_player_id UUID,
  p_rule_id TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_game games%ROWTYPE;
  v_player players%ROWTYPE;
BEGIN
  SELECT * INTO v_game FROM games WHERE id = p_game_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Game not found'; END IF;

  IF v_game.passphrase_hash != crypt(p_passphrase, v_game.passphrase_hash) THEN
    RAISE EXCEPTION 'Invalid passphrase';
  END IF;

  IF v_game.phase != 'veto' THEN RAISE EXCEPTION 'Game is not in veto phase'; END IF;

  SELECT * INTO v_player FROM players WHERE id = p_player_id AND game_id = p_game_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Player not found'; END IF;
  IF v_player.bonus_votes < 1 THEN RAISE EXCEPTION 'You do not have veto power'; END IF;

  IF NOT EXISTS(SELECT 1 FROM rules WHERE id = p_rule_id::uuid AND game_id = p_game_id) THEN
    RAISE EXCEPTION 'Rule not found';
  END IF;

  UPDATE games SET vetoed_rule_id = p_rule_id, phase = 'results' WHERE id = p_game_id;
  RETURN json_build_object('ok', true);
END;
$$;

-- Set bonus votes for a player (host only, lobby phase)
CREATE OR REPLACE FUNCTION set_bonus_votes(
  p_game_id TEXT,
  p_passphrase TEXT,
  p_host_id UUID,
  p_target_player_id UUID,
  p_bonus_votes INTEGER
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_game games%ROWTYPE;
  v_host players%ROWTYPE;
BEGIN
  SELECT * INTO v_game FROM games WHERE id = p_game_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Game not found'; END IF;

  IF v_game.passphrase_hash != crypt(p_passphrase, v_game.passphrase_hash) THEN
    RAISE EXCEPTION 'Invalid passphrase';
  END IF;

  IF v_game.phase != 'lobby' THEN
    RAISE EXCEPTION 'Can only set bonus votes in the lobby';
  END IF;

  SELECT * INTO v_host FROM players WHERE id = p_host_id AND game_id = p_game_id;
  IF NOT FOUND OR NOT v_host.is_host THEN
    RAISE EXCEPTION 'Only the host can set bonus votes';
  END IF;

  UPDATE players SET bonus_votes = p_bonus_votes
  WHERE id = p_target_player_id AND game_id = p_game_id;

  RETURN json_build_object('ok', true);
END;
$$;

-- ============================================================
-- Realtime: Add tables to supabase_realtime publication
-- (You may also need to enable this in the Supabase dashboard
--  under Database > Replication)
-- ============================================================

ALTER PUBLICATION supabase_realtime ADD TABLE games;
ALTER PUBLICATION supabase_realtime ADD TABLE players;
ALTER PUBLICATION supabase_realtime ADD TABLE rules;
ALTER PUBLICATION supabase_realtime ADD TABLE votes;
