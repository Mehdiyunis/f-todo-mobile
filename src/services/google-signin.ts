// Configure Google Sign-In lazily so OTA updates can supply the web client ID
// without touching the native layer.
export function configureGoogleSignIn(): boolean {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) return false;

  try {
    const { GoogleSignin } = require("@react-native-google-signin/google-signin");
    GoogleSignin.configure({ webClientId });
    return true;
  } catch (error) {
    console.warn("Google Sign-In configure failed:", error);
    return false;
  }
}
