import { createContext, useContext } from 'react';
import type { MuscleId } from './data/exercises';
import type { RankChange } from './store/store';

export type Tab = 'home' | 'train' | 'ranking' | 'profile';

export type Route =
  | { name: 'muscle'; id: MuscleId }
  | { name: 'exercise'; id: string }
  | { name: 'plan'; id: string | null }
  | { name: 'session' }
  | { name: 'summary'; sessionId: string | null; changes: RankChange[] }
  | { name: 'rankup'; change: RankChange };

export type Nav = {
  tab: Tab;
  setTab: (t: Tab) => void;
  push: (r: Route) => void;
  pop: () => void;
  replace: (r: Route) => void;
};

export const NavCtx = createContext<Nav | null>(null);
export const useNav = () => {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav poza NavCtx');
  return n;
};
