import { useMemo } from 'react';
import { useCloud } from '../cloud/cloud';
import { SAMPLE_FRIENDS } from '../data/friends';
import { useStore } from '../store/store';
import { Body, evaluateLift, evaluateMuscles, overallLevel, rankOf, Rank } from './strength';

export type Standing = { id: string; name: string; me: boolean; level: number; rank: Rank; ratio: number | null };

type Person = { id: string; name: string; me: boolean; body: Body; maxes: Record<string, number> };

type FriendLike = { id: string; name: string; body: Body; maxes: Record<string, number> };

export function standings(all: Person[], exId: string | null): Standing[] {
  const rows: Standing[] = [];
  for (const p of all) {
    if (exId) {
      const load = p.maxes[exId];
      if (load == null) continue;
      const r = evaluateLift(exId, load, p.body);
      rows.push({ id: p.id, name: p.name, me: p.me, level: r.level, rank: r.rank, ratio: r.ratio });
    } else {
      const lv = overallLevel(evaluateMuscles(p.maxes, p.body));
      if (lv == null) continue;
      rows.push({ id: p.id, name: p.name, me: p.me, level: lv, rank: rankOf(lv), ratio: null });
    }
  }
  return rows.sort((a, b) => b.level - a.level);
}

export function useStrength() {
  const { state } = useStore();
  const cloud = useCloud();
  // zalogowany → prawdziwi znajomi z konta, niezalogowany → przykładowi
  const loggedIn = !!cloud.session;
  const friendList: FriendLike[] = useMemo(
    () =>
      loggedIn
        ? cloud.friends.map((f) => ({ id: f.id, name: f.name || 'Bez imienia', body: { weight: Number(f.weight), height: f.height, sex: f.sex }, maxes: f.maxes ?? {} }))
        : SAMPLE_FRIENDS,
    [loggedIn, cloud.friends],
  );
  return useMemo(() => {
    const body = state.profile;
    const muscles = evaluateMuscles(state.maxes, body);
    const overall = overallLevel(muscles);
    const me: Person = { id: 'me', name: state.profile.name || 'Ty', me: true, body, maxes: state.maxes };
    const all: Person[] = [me, ...friendList.map((f) => ({ ...f, me: false }))];
    const overallBoard = standings(all, null);
    const myPos = overallBoard.findIndex((s) => s.me);
    return {
      body,
      muscles,
      overall,
      overallRank: overall == null ? null : rankOf(overall),
      people: all,
      overallBoard,
      myPos: myPos < 0 ? null : myPos + 1,
      sampleFriends: !loggedIn,
      isTop1: (exId: string) => {
        const b = standings(all, exId);
        return b.length > 1 && b[0].me;
      },
    };
  }, [state.maxes, state.profile, friendList]);
}
