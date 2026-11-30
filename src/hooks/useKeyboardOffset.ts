import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  useWindowDimensions,
  type KeyboardEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Dinamik, cihaza görə klaviatura kompensasiyası.
 *
 * Android klaviaturaya yer açmaq üçün pəncərəni kiçildə, safe-area insetini
 * artıra və ya heç nə etməyə bilər. Buna görə sistemin artıq həll etdiyi
 * hissəni çıxırıq və yalnız qalan (üstünü örtən) hissəni qaytarırıq.
 *
 * Vacib: baza ölçüləri yalnız klaviatura tam bağlandıqda yenilənir. Açılış
 * zamanı pəncərə artıq kiçilmiş ola bilər; onu baza kimi götürmək kompensasiyanı
 * ikiqat artırır və UI ekranın yuxarısına qalxır.
 */
export function useKeyboardOffset() {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [offset, setOffset] = useState(0);

  // Klaviatura hadisələrinin içində sinxron oxumaq üçün son ölçülər.
  const current = useRef({ inset: insets.bottom, window: windowHeight });
  current.current = { inset: insets.bottom, window: windowHeight };

  const base = useRef({ inset: insets.bottom, window: windowHeight });
  const active = useRef(false);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scheduleBase() {
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      if (!active.current) base.current = { ...current.current };
    }, 100);
  }

  useEffect(() => {
    const onShow = (event: KeyboardEvent) => {
      active.current = true;
      if (settle.current) clearTimeout(settle.current);

      const handledBySystem = Math.max(
        0,
        current.current.inset - base.current.inset,
        base.current.window - current.current.window,
      );
      const needed = Math.round(event.endCoordinates.height - handledBySystem);
      // Qoruma: kompensasiya ekranın yarısından çoxunu keçməsin.
      setOffset(
        Math.max(0, Math.min(needed, Math.round(current.current.window * 0.5))),
      );
    };

    const onHide = () => {
      active.current = false;
      setOffset(0);
      scheduleBase();
    };

    const subscriptions = [
      Keyboard.addListener("keyboardWillShow", onShow),
      Keyboard.addListener("keyboardDidShow", onShow),
      Keyboard.addListener("keyboardWillHide", onHide),
      Keyboard.addListener("keyboardDidHide", onHide),
    ];

    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
      if (settle.current) clearTimeout(settle.current);
    };
  }, []);

  // Klaviatura yoxken ölçülər dəyişərsə (məs. safe-area hesablananda) bazanı
  // yenilə. Klaviatura açılış hadisəsi bu müddətdə gəlsə, yeniləmə ləğv olunur.
  useEffect(() => {
    if (active.current) return;
    scheduleBase();
  }, [insets.bottom, windowHeight]);

  return offset;
}
