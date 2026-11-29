import * as Linking from "expo-linking";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function deleteAccount(
  supabase: SupabaseClient | null,
): Promise<string | null> {
  if (!supabase) return "Supabase bağlantısı qurulmayıb.";
  const { data, error: sessionError } = await supabase.auth.getUser();
  if (sessionError || !data.user)
    return "Sessiya etibarlı deyil. Yenidən daxil olun.";
  const { error } = await supabase.rpc("delete_own_account");
  if (error) return error.message;
  await supabase.auth.signOut();
  return null;
}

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

  if (parsedUrl.path?.replace(/^\/+/, "") === "auth/callback") {
    return null;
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
