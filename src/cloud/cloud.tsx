import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useStore } from '../store/store';
import { CloudProfile, cloudConfigured, supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

type Ctx = {
  configured: boolean;
  session: Session | null;
  me: CloudProfile | null;
  friends: CloudProfile[];
  busy: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  addFriend: (code: string) => Promise<CloudProfile>;
  removeFriend: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
  /** Trwale usuwa konto z serwera (profil, maksy, znajomości) i wylogowuje. */
  deleteAccount: () => Promise<void>;
};

const CloudCtx = createContext<Ctx | null>(null);

const ERRORS: Record<string, string> = {
  code_not_found: 'Nie ma takiego kodu.',
  own_code: 'To twój własny kod.',
  not_authenticated: 'Najpierw się zaloguj.',
};
const humanError = (m: string) => Object.entries(ERRORS).find(([k]) => m.includes(k))?.[1] ?? m;

/** Łączenie maksów z dwóch urządzeń: z każdego ćwiczenia bierzemy lepszy wynik. */
function mergeMaxes(a: Record<string, number>, b: Record<string, number>) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) if (out[k] == null || v > out[k]) out[k] = v;
  return out;
}

export function CloudProvider({ children }: { children: React.ReactNode }) {
  const { state, ready, setProfile, replaceMaxes } = useStore();
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<CloudProfile | null>(null);
  const [friends, setFriends] = useState<CloudProfile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const synced = useRef(false);
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // sesja
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    // odświeżanie tokenu tylko gdy aplikacja jest na wierzchu
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') supabase!.auth.startAutoRefresh();
      else supabase!.auth.stopAutoRefresh();
    });
    return () => { data.subscription.unsubscribe(); sub.remove(); };
  }, []);

  const loadFriends = useCallback(async () => {
    if (!supabase) return;
    const { data, error: e } = await supabase.from('friendships').select('friend_id');
    if (e) { setError(e.message); return; }
    const ids = (data ?? []).map((r: { friend_id: string }) => r.friend_id);
    if (!ids.length) { setFriends([]); return; }
    const res = await supabase.from('profiles').select('*').in('id', ids);
    if (res.error) setError(res.error.message);
    else setFriends((res.data ?? []) as CloudProfile[]);
  }, []);

  // po zalogowaniu: pobierz profil, połącz z lokalnymi danymi, wyślij
  useEffect(() => {
    if (!supabase || !session || !ready) { synced.current = false; if (!session) { setMe(null); setFriends([]); } return; }
    let cancelled = false;
    (async () => {
      const { data, error: e } = await supabase!.from('profiles').select('*').eq('id', session.user.id).single();
      if (cancelled) return;
      if (e || !data) { setError(e?.message ?? 'Brak profilu. Czy schemat bazy jest wgrany?'); return; }
      const remote = data as CloudProfile;
      const merged = mergeMaxes(state.maxes, remote.maxes ?? {});
      replaceMaxes(merged);
      // lokalne dane ciała mają pierwszeństwo, jeśli były już wpisane; puste imię bierzemy z Google
      const name = state.profile.name || remote.name;
      if (!state.profile.name && remote.name) setProfile({ name: remote.name });
      const upd = { name, weight: state.profile.weight, height: state.profile.height, sex: state.profile.sex, maxes: merged, updated_at: new Date().toISOString() };
      const res = await supabase!.from('profiles').update(upd).eq('id', session.user.id).select().single();
      if (!cancelled) {
        setMe((res.data as CloudProfile) ?? { ...remote, ...upd });
        synced.current = true;
        loadFriends();
      }
    })();
    return () => { cancelled = true; };
  }, [session?.user.id, ready]);

  // każda zmiana maksów / ciała → wyślij (z opóźnieniem)
  useEffect(() => {
    if (!supabase || !session || !synced.current) return;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      const upd = {
        name: state.profile.name, weight: state.profile.weight, height: state.profile.height, sex: state.profile.sex,
        maxes: state.maxes, updated_at: new Date().toISOString(),
      };
      const { data } = await supabase!.from('profiles').update(upd).eq('id', session.user.id).select().single();
      if (data) setMe(data as CloudProfile);
    }, 1500);
  }, [state.maxes, state.profile, session?.user.id]);

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return;
    setError(null);
    setBusy(true);
    try {
      if (Platform.OS === 'web') {
        await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
        return;
      }
      const redirectTo = Linking.createURL('auth-callback');
      const { data, error: e } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } });
      if (e || !data?.url) throw e ?? new Error('Brak adresu logowania');
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== 'success') return;
      const u = new URL(res.url);
      const code = u.searchParams.get('code');
      const err = u.searchParams.get('error_description');
      if (err) throw new Error(err);
      if (code) {
        const ex = await supabase.auth.exchangeCodeForSession(code);
        if (ex.error) throw ex.error;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      configured: cloudConfigured,
      session,
      me,
      friends,
      busy,
      error,
      signInWithGoogle,
      signOut: async () => { await supabase?.auth.signOut(); },
      addFriend: async (code) => {
        if (!supabase) throw new Error('Brak połączenia z serwerem');
        const { data, error: e } = await supabase.rpc('add_friend', { code: code.trim().toUpperCase() });
        if (e) throw new Error(humanError(e.message));
        await loadFriends();
        return data as CloudProfile;
      },
      removeFriend: async (id) => {
        if (!supabase) return;
        const { error: e } = await supabase.rpc('remove_friend', { friend: id });
        if (e) throw new Error(humanError(e.message));
        await loadFriends();
      },
      refresh: loadFriends,
      deleteAccount: async () => {
        if (!supabase) return;
        const { error: e } = await supabase.rpc('delete_account');
        if (e) throw new Error(humanError(e.message));
        // konto już nie istnieje – czyścimy sesję lokalnie, bez pytania serwera
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
        setMe(null);
        setFriends([]);
      },
    }),
    [session, me, friends, busy, error, signInWithGoogle, loadFriends],
  );

  return <CloudCtx.Provider value={value}>{children}</CloudCtx.Provider>;
}

export function useCloud() {
  const c = useContext(CloudCtx);
  if (!c) throw new Error('useCloud poza CloudProvider');
  return c;
}

/** Link-zaproszenie: overload://add/OVL-XXXX */
export const inviteLink = (code: string) => Linking.createURL(`add/${code}`);

/** Wyciąga kod z linku-zaproszenia. */
export function codeFromUrl(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/add\/(OVL-[A-Z0-9]{4})/i);
  return m ? m[1].toUpperCase() : null;
}
