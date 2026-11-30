import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Constants from "expo-constants";
import { useEffect } from "react";
import { useRouter } from "expo-router";
import { configureGoogleSignIn } from "@/services/google-signin";
import { supabase } from "@/services/supabase";
import * as WebBrowser from "expo-web-browser";

if (Constants.appOwnership !== "expo") configureGoogleSignIn();
WebBrowser.maybeCompleteAuthSession();

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) router.replace("/");
    });
    return () => subscription.unsubscribe();
  }, [router]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }} />
    </SafeAreaProvider>
  );
}
