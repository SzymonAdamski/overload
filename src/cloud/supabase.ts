import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** Bez URL i klucza aplikacja działa dalej lokalnie, tylko bez kont. */
export const cloudConfigured = !!url && !!key;

export const supabase: SupabaseClient | null = cloudConfigured
  ? createClient(url, key, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
        flowType: 'pkce',
      },
    })
  : null;

export type CloudProfile = {
  id: string;
  name: string;
  friend_code: string;
  weight: number;
  height: number;
  sex: 'm' | 'f';
  maxes: Record<string, number>;
  updated_at: string;
};
