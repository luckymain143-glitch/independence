import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';

const DEFAULT_SUPABASE_URL = 'https://acleldqwwqnpnaguwgqk.supabase.co';

let cachedBrowserClient: SupabaseClient<Database> | null = null;
let cachedKeySignature = '';
let runtimePublicConfig: { url: string; publishableKey: string } | null = null;
let runtimeHydrationPromise: Promise<{
  url: string;
  publishableKey: string;
  configured: boolean;
}> | null = null;

export function getSupabasePublicConfig(): {
  url: string;
  publishableKey: string;
  configured: boolean;
} {
  const url = (
    import.meta.env.VITE_SUPABASE_URL ||
    runtimePublicConfig?.url ||
    DEFAULT_SUPABASE_URL
  ).trim();
  const publishableKey = (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    runtimePublicConfig?.publishableKey ||
    ''
  ).trim();
  return {
    url,
    publishableKey,
    configured: Boolean(url && publishableKey),
  };
}

export async function hydrateSupabasePublicConfig(): Promise<{
  url: string;
  publishableKey: string;
  configured: boolean;
}> {
  const current = getSupabasePublicConfig();
  if (current.configured) {
    return current;
  }
  if (!runtimeHydrationPromise) {
    runtimeHydrationPromise = (async () => {
      try {
        const res = await fetch('/api/db/public/config', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as {
            supabaseUrl?: string;
            supabasePublishableKey?: string;
            configured?: boolean;
          };
          const pubKey = String(data.supabasePublishableKey || '').trim();
          const url = String(data.supabaseUrl || DEFAULT_SUPABASE_URL).trim();
          if (data.configured && pubKey && !pubKey.startsWith('sb_secret_')) {
            runtimePublicConfig = { url, publishableKey: pubKey };
          }
        }
      } catch {
        // Keep unconfigured state if endpoint unavailable
      } finally {
        runtimeHydrationPromise = null;
      }
      return getSupabasePublicConfig();
    })();
  }
  return runtimeHydrationPromise;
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
