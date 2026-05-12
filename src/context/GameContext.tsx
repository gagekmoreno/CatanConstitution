import { createContext, useContext, useReducer, type ReactNode, type Dispatch } from 'react';
import type { GameState, Game, Player, Rule, Vote, TallyResult } from '../types';

const initialState: GameState = {
  gameId: null,
  playerId: null,
  passphrase: null,
  game: null,
  players: [],
  rules: [],
  votes: [],
  results: null,
  myRuleIds: [],
  loading: false,
  error: null,
};

type Action =
  | { type: 'SET_SESSION'; gameId: string; playerId: string; passphrase: string }
  | { type: 'SET_GAME'; game: Game }
  | { type: 'SET_PLAYERS'; players: Player[] }
  | { type: 'UPDATE_PLAYER'; player: Player }
  | { type: 'ADD_PLAYER'; player: Player }
  | { type: 'SET_RULES'; rules: Rule[] }
  | { type: 'SET_VOTES'; votes: Vote[] }
  | { type: 'SET_RESULTS'; results: TallyResult }
  | { type: 'ADD_MY_RULE'; ruleId: string }
  | { type: 'SET_MY_RULES'; ruleIds: string[] }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'RESET' };

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SET_SESSION':
      return { ...state, gameId: action.gameId, playerId: action.playerId, passphrase: action.passphrase };
    case 'SET_GAME':
      return { ...state, game: action.game };
    case 'SET_PLAYERS':
      return { ...state, players: action.players };
    case 'UPDATE_PLAYER':
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === action.player.id ? action.player : p
        ),
      };
    case 'ADD_PLAYER':
      if (state.players.some((p) => p.id === action.player.id)) return state;
      return { ...state, players: [...state.players, action.player] };
    case 'SET_RULES':
      return { ...state, rules: action.rules };
    case 'SET_VOTES':
      return { ...state, votes: action.votes };
    case 'SET_RESULTS':
      return { ...state, results: action.results };
    case 'ADD_MY_RULE':
      if (state.myRuleIds.includes(action.ruleId)) return state;
      return { ...state, myRuleIds: [...state.myRuleIds, action.ruleId] };
    case 'SET_MY_RULES':
      return { ...state, myRuleIds: action.ruleIds };
    case 'SET_LOADING':
      return { ...state, loading: action.loading };
    case 'SET_ERROR':
      return { ...state, error: action.error };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

const GameContext = createContext<GameState>(initialState);
const DispatchContext = createContext<Dispatch<Action>>(() => {});

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <GameContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>
        {children}
      </DispatchContext.Provider>
    </GameContext.Provider>
  );
}

export function useGameState() {
  return useContext(GameContext);
}

export function useGameDispatch() {
  return useContext(DispatchContext);
}
