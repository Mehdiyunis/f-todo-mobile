import { useEffect } from "react";
import { AppState } from "react-native";

/**
 * Offline yazılmış dəyişiklikləri internet qayıdanda və ya app yenidən
 * aktivləşəndə səssiz sinxronlaşdırır. NetInfo native modulu tələb etmir.
 */
export function useAutoSync(
  enabled: boolean,
  sync: () => void,
  intervalMs: number,
) {
  useEffect(() => {
    if (!enabled) return;

    sync();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });
    const timer = setInterval(sync, intervalMs);

    return () => {
      subscription.remove();
      clearInterval(timer);
    };
  }, [enabled, intervalMs, sync]);
}
