import type {
  Vote,
  VotingMethod,
  TallyResult,
  TallyRound,
  RankedVoteData,
  FPTPVoteData,
  ApprovalVoteData,
  ScoreVoteData,
} from '../types';

export function tally(
  votes: Vote[],
  ruleIds: string[],
  method: VotingMethod,
  numWinners: number
): TallyResult {
  switch (method) {
    case 'ranked':
      return tallyRanked(
        votes.map((v) => v.data as RankedVoteData),
        ruleIds,
        numWinners
      );
    case 'fptp':
      return tallySimple(
        votes.map((v) => v.data as FPTPVoteData),
        ruleIds,
        numWinners,
        countFPTP
      );
    case 'approval':
      return tallySimple(
        votes.map((v) => v.data as ApprovalVoteData),
        ruleIds,
        numWinners,
        countApproval
      );
    case 'score':
      return tallySimple(
        votes.map((v) => v.data as ScoreVoteData),
        ruleIds,
        numWinners,
        countScore
      );
  }
}

function countFPTP(picks: FPTPVoteData[], ruleIds: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const id of ruleIds) counts[id] = 0;
  for (const pick of picks) {
    if (pick in counts) counts[pick]++;
  }
  return counts;
}

function countApproval(approvals: ApprovalVoteData[], ruleIds: string[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const id of ruleIds) counts[id] = 0;
  for (const ballot of approvals) {
    for (const id of ballot) {
      if (id in counts) counts[id]++;
    }
  }
  return counts;
}

function countScore(scores: ScoreVoteData[], ruleIds: string[]): Record<string, number> {
  const totals: Record<string, number> = {};
  const voteCounts: Record<string, number> = {};
  for (const id of ruleIds) {
    totals[id] = 0;
    voteCounts[id] = 0;
  }
  for (const ballot of scores) {
    for (const [id, score] of Object.entries(ballot)) {
      if (id in totals) {
        totals[id] += score;
        voteCounts[id]++;
      }
    }
  }
  const averages: Record<string, number> = {};
  for (const id of ruleIds) {
    averages[id] = voteCounts[id] > 0
      ? Math.round((totals[id] / voteCounts[id]) * 100) / 100
      : 0;
  }
  return averages;
}

function tallySimple<T>(
  ballots: T[],
  ruleIds: string[],
  numWinners: number,
  countFn: (ballots: T[], ruleIds: string[]) => Record<string, number>
): TallyResult {
  const counts = countFn(ballots, ruleIds);
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);

  const winners: string[] = [];
  const tied: string[] = [];

  if (sorted.length === 0) {
    return { winners: [], tied: [], rounds: [{ counts }] };
  }

  const cutoffScore = sorted[Math.min(numWinners - 1, sorted.length - 1)][1];

  for (const [id, score] of sorted) {
    if (score > cutoffScore) {
      winners.push(id);
    } else if (score === cutoffScore) {
      tied.push(id);
    }
  }

  if (winners.length + tied.length <= numWinners) {
    winners.push(...tied);
    return { winners, tied: [], rounds: [{ counts }] };
  }

  return { winners, tied, rounds: [{ counts }] };
}

function tallyRanked(
  ballots: RankedVoteData[],
  ruleIds: string[],
  seats: number
): TallyResult {
  const quota = Math.floor(ballots.length / (seats + 1)) + 1;
  const weights = ballots.map(() => 1.0);
  const elected: string[] = [];
  const eliminated = new Set<string>();
  const active = new Set(ruleIds);
  const rounds: TallyRound[] = [];

  while (elected.length < seats && active.size > 0) {
    const counts: Record<string, number> = {};
    for (const id of active) counts[id] = 0;

    for (let i = 0; i < ballots.length; i++) {
      if (weights[i] <= 0) continue;
      const top = ballots[i].find((id) => active.has(id));
      if (top) counts[top] += weights[i];
    }

    const round: TallyRound = { counts: { ...counts } };

    const newlyElected: string[] = [];
    for (const id of active) {
      if (counts[id] >= quota) {
        newlyElected.push(id);
      }
    }

    if (newlyElected.length > 0) {
      for (const winner of newlyElected) {
        elected.push(winner);
        active.delete(winner);
        round.elected = winner;

        const surplus = counts[winner] - quota;
        const fraction = surplus / counts[winner];
        for (let i = 0; i < ballots.length; i++) {
          const top = ballots[i].find(
            (id) => id === winner || active.has(id)
          );
          if (top === winner) {
            weights[i] *= fraction;
          }
        }

        if (elected.length >= seats) break;
      }
    } else {
      if (active.size + elected.length <= seats) {
        for (const id of active) {
          elected.push(id);
          round.elected = id;
        }
        active.clear();
      } else {
        let minVotes = Infinity;
        let minCandidate = '';
        for (const id of active) {
          if (counts[id] < minVotes) {
            minVotes = counts[id];
            minCandidate = id;
          }
        }
        active.delete(minCandidate);
        eliminated.add(minCandidate);
        round.eliminated = minCandidate;
      }
    }

    rounds.push(round);
  }

  return { winners: elected, tied: [], rounds };
}
