import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Constants from "expo-constants";
import { useEffect } from "react";
import { useRouter } from "expo-router";
import { supabase } from "@/services/supabase";
import * as WebBrowser from "expo-web-browser";

const isExpoGo = Constants.appOwnership === "expo";
const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
if (!isExpoGo && webClientId) {
  try {
    require("@react-native-google-signin/google-signin").GoogleSignin.configure({ webClientId });
  } catch (error) {
    console.warn("Native Google Sign-In is unavailable in this runtime:", error);
  }
}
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
