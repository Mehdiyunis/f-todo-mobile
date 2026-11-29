import { useEffect, useState } from "react";
import { AppState, Pressable, StyleSheet, Text, View } from "react-native";
import * as Updates from "expo-updates";
import { palette } from "@/constants/theme";

export function UpdateBanner() {
  const { isUpdateAvailable, isUpdatePending, isChecking, isDownloading } =
    Updates.useUpdates();
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!Updates.isEnabled) return;
    const check = () => {
      if (AppState.currentState === "active") {
        void Updates.checkForUpdateAsync().catch(() => {});
      }
    };
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    return () => subscription.remove();
  }, []);

  async function install() {
    setBusy(true);
    setError("");
    try {
      if (!isUpdatePending) await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch {
      setError("Yeniləmə alınmadı. Yenidən cəhd edin.");
      setBusy(false);
    }
  }

  if (dismissed || (!isUpdateAvailable && !isUpdatePending)) return null;

  return (
    <View style={s.wrap}>
      <View style={s.card}>
        <View style={s.copy}>
          <Text style={s.title}>
            {isUpdatePending ? "Yeniləmə hazırdır" : "Yeniləmə mövcuddur"}
          </Text>
          <Text style={s.sub}>
            {error ||
              (isChecking || isDownloading || busy
                ? "Hazırlanır…"
                : "Yeni versiyanı quraşdırmaq üçün toxunun.")}
          </Text>
        </View>
        <Pressable
          style={s.button}
          onPress={install}
          disabled={busy || isChecking || isDownloading}
        >
          <Text style={s.buttonText}>{busy ? "…" : "Yenilə"}</Text>
        </Pressable>
        <Pressable
          style={s.close}
          onPress={() => setDismissed(true)}
          accessibilityRole="button"
          accessibilityLabel="Bağla"
        >
          <Text style={s.closeText}>✕</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 88,
    zIndex: 60,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: palette.surfaceElevated,
    borderWidth: 1,
    borderColor: palette.border,
  },
  copy: { flex: 1 },
  title: { color: palette.textPrimary, fontSize: 14, fontWeight: "600" },
  sub: { color: palette.textSecondary, fontSize: 12, marginTop: 3 },
  button: {
    minWidth: 70,
    minHeight: 36,
    borderRadius: 999,
    backgroundColor: palette.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#1A1A1A", fontSize: 13, fontWeight: "700" },
  close: { padding: 6 },
  closeText: { color: palette.textSecondary, fontSize: 13 },
});
