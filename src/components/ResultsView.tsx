import { useGameState } from '../context/GameContext';

const METHOD_LABELS: Record<string, string> = {
  ranked: 'Ranked Choice (STV)',
  fptp: 'First Past the Post',
  approval: 'Approval Voting',
  score: 'Score Voting',
};

export default function ResultsView() {
  const { game, rules, results } = useGameState();

  if (!game || !results) {
    return <p className="text-center text-stone-400">Computing results...</p>;
  }

  const ruleMap = new Map(rules.map((r) => [r.id, r]));

  return (
    <div>
      <div className="bg-white rounded-lg shadow-md p-6 mb-4">
        <h2 className="text-xl font-bold text-red-900 mb-1">Results</h2>
        <p className="text-sm text-stone-400 mb-6">
          {METHOD_LABELS[game.voting_method]} &middot; {game.num_winners}{' '}
          {game.num_winners === 1 ? 'winner' : 'winners'}
        </p>

        {game.vetoed_rule_id && (() => {
          const vetoedRule = ruleMap.get(game.vetoed_rule_id);
          return (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
              <p className="text-red-700 text-sm font-medium">
                Vetoed: {vetoedRule?.title ?? 'Unknown rule'}
              </p>
              <p className="text-red-500 text-xs">
                This rule was vetoed by the previous winner.
              </p>
            </div>
          );
        })()}

        {results.winners.length > 0 && (
          <div className="space-y-3 mb-4">
            <h3 className="text-sm font-medium text-green-700 uppercase tracking-wide">Winners</h3>
            {results.winners.map((id, i) => {
              const rule = ruleMap.get(id);
              if (!rule) return null;
              return (
                <div
                  key={id}
                  className="p-4 bg-[#e8d5a8] border-2 border-[#c9a020] rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold text-red-700">#{i + 1}</span>
                    <div className="min-w-0">
                      <p className="font-bold text-stone-800 text-lg">{rule.title}</p>
                      <p className="text-sm text-stone-600">{rule.description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {results.tied.length > 0 && (
          <div className="space-y-3">
            <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-3">
              <p className="text-yellow-800 font-medium text-sm">
                Tie detected! These rules are tied for the remaining {game.num_winners - results.winners.length === 1 ? 'spot' : 'spots'}.
                The group should decide how to break the tie.
              </p>
            </div>
            {results.tied.map((id) => {
              const rule = ruleMap.get(id);
              if (!rule) return null;
              return (
                <div
                  key={id}
                  className="p-4 bg-yellow-50 border-2 border-dashed border-yellow-400 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold text-yellow-600">?</span>
                    <div className="min-w-0">
                      <p className="font-bold text-stone-800 text-lg">{rule.title}</p>
                      <p className="text-sm text-stone-600">{rule.description}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-4">
        <h3 className="text-lg font-bold text-stone-700 mb-4">All Rules</h3>
        <div className="space-y-2">
          {rules.map((rule) => {
            const isWinner = results.winners.includes(rule.id);
            const isTied = results.tied.includes(rule.id);
            const isVetoed = game.vetoed_rule_id === rule.id;
            return (
              <div
                key={rule.id}
                className={`p-3 rounded-lg border ${
                  isVetoed
                    ? 'bg-red-50 border-red-200'
                    : isWinner
                      ? 'bg-[#f0e4c4] border-[#c9a020]'
                      : isTied
                        ? 'bg-yellow-50 border-yellow-300'
                        : 'bg-stone-50 border-stone-200'
                }`}
              >
                <p className={`font-medium ${isVetoed ? 'text-red-400 line-through' : 'text-stone-700'}`}>{rule.title}</p>
                <p className={`text-xs ${isVetoed ? 'text-red-300' : 'text-stone-400'}`}>{rule.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {results.rounds.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-bold text-stone-700 mb-4">
            {game.voting_method === 'ranked' ? 'Round-by-Round Breakdown' : 'Vote Counts'}
          </h3>
          {results.rounds.map((round, i) => (
            <div key={i} className="mb-4 last:mb-0">
              {game.voting_method === 'ranked' && (
                <h4 className="text-sm font-medium text-stone-500 mb-2">Round {i + 1}</h4>
              )}
              <div className="space-y-1">
                {Object.entries(round.counts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([ruleId, count]) => {
                    const rule = ruleMap.get(ruleId);
                    const isElected = round.elected === ruleId;
                    const isEliminated = round.eliminated === ruleId;
                    return (
                      <div
                        key={ruleId}
                        className={`flex items-center justify-between p-2 rounded text-sm ${
                          isElected
                            ? 'bg-green-50 text-green-700'
                            : isEliminated
                              ? 'bg-red-50 text-red-600 line-through'
                              : 'text-stone-600'
                        }`}
                      >
                        <span>{rule?.title ?? ruleId}</span>
                        <span className="font-mono font-medium">
                          {typeof count === 'number' && count % 1 !== 0
                            ? count.toFixed(2)
                            : count}
                          {game.voting_method === 'score' && ' avg'}
                        </span>
                      </div>
                    );
                  })}
              </div>
              {round.elected && (
                <p className="text-xs text-green-600 mt-1">
                  Elected: {ruleMap.get(round.elected)?.title}
                </p>
              )}
              {round.eliminated && (
                <p className="text-xs text-red-500 mt-1">
                  Eliminated: {ruleMap.get(round.eliminated)?.title}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
