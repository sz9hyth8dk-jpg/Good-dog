import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const supabase = url && key ? createClient(url, key) : null;

export type Profile = { id: string; name: string; avatar: string };
export type Activity = {
  id: string; activity_date: string; kind: 'meal' | 'walk'; slot: string;
  done_at: string; profile_id: string; note: string | null;
};
