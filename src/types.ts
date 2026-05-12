export type Phase = 'lobby' | 'submit' | 'vote' | 'veto' | 'results';
export type VotingMethod = 'ranked' | 'fptp' | 'approval' | 'score';

export interface Game {
  id: string;
  passphrase_hash: string;
  host_name: string;
  phase: Phase;
  num_winners: number;
  voting_method: VotingMethod;
  max_submissions: number;
  vetoed_rule_id: string | null;
  created_at: string;
}

export interface Player {
  id: string;
  game_id: string;
  display_name: string;
  is_host: boolean;
  submission_count: number;
  vote_count: number;
  bonus_votes: number;
  joined_at: string;
}

export interface Rule {
  id: string;
  game_id: string;
  title: string;
  description: string;
  created_at: string;
}

export interface Vote {
  id: string;
  game_id: string;
  method: VotingMethod;
  data: RankedVoteData | FPTPVoteData | ApprovalVoteData | ScoreVoteData;
  created_at: string;
}

export type RankedVoteData = string[];
export type FPTPVoteData = string;
export type ApprovalVoteData = string[];
export type ScoreVoteData = Record<string, number>;

export interface TallyResult {
  winners: string[];
  tied: string[];
  rounds: TallyRound[];
}

export interface TallyRound {
  counts: Record<string, number>;
  elected?: string;
  eliminated?: string;
}

export interface GameState {
  gameId: string | null;
  playerId: string | null;
  passphrase: string | null;
  game: Game | null;
  players: Player[];
  rules: Rule[];
  votes: Vote[];
  results: TallyResult | null;
  myRuleIds: string[];
  loading: boolean;
  error: string | null;
}
