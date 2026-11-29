import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase } from "@/services/supabase";

export default function AuthCallback() {
  const params = useLocalSearchParams<{ code?: string }>();
  const { code } = params;
  const router = useRouter();

  useEffect(() => {
    let active = true;
    async function completeSignIn() {
      if (code && supabase) {
        const result = await supabase.auth.exchangeCodeForSession(code);
        if (result.error) console.error("OAuth callback failed:", result.error);
      }
      if (active) router.replace("/");
    }
    void completeSignIn();
    return () => {
      active = false;
    };
  }, [code, router]);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator />
    </View>
  );
}
