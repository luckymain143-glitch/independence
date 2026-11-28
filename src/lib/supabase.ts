import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';

const DEFAULT_SUPABASE_URL = 'https://acleldqwwqnpnaguwgqk.supabase.co';

let cachedBrowserClient: SupabaseClient<Database> | null = null;
let cachedKeySignature = '';

export function getSupabasePublicConfig(): {
  url: string;
  publishableKey: string;
  configured: boolean;
} {
  const url = (import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
  const publishableKey = (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  return {
    url,
    publishableKey,
    configured: Boolean(url && publishableKey),
  };
}

export function getSupabaseBrowserClient(): SupabaseClient<Database> | null {
  const { url, publishableKey, configured } = getSupabasePublicConfig();
  if (!configured) return null;

  const sig = `${url}::${publishableKey}`;
  if (!cachedBrowserClient || cachedKeySignature !== sig) {
    cachedKeySignature = sig;
    cachedBrowserClient = createClient<Database>(url, publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return cachedBrowserClient;
}
