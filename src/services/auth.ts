import * as Linking from "expo-linking";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function consumeAuthUrl(
  authUrl: string,
  supabase: SupabaseClient | null,
) {
  if (!supabase) return null;

  const parsedUrl = Linking.parse(authUrl);
  const params = { ...parsedUrl.queryParams } as Record<string, string>;
  const hash = authUrl.split("#")[1];

  if (hash) {
    new URLSearchParams(hash).forEach((value, key) => {
      params[key] = value;
    });
  }

  if (params.code) {
    return (await supabase.auth.exchangeCodeForSession(params.code)).error;
  }

  if (params.access_token && params.refresh_token) {
    return (
      await supabase.auth.setSession({
        access_token: params.access_token,
        refresh_token: params.refresh_token,
      })
    ).error;
  }

  return null;
}
