import { useMemo, useRef } from "react";
import { Animated, PanResponder } from "react-native";

type ViewSwipeOptions = {
  enabled: boolean;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
};

const DRAG_LIMIT = 90;
const DISTANCE = 60;

/**
 * Şaquli scroll-u pozmadan üfüqi swipe ilə səhifə dəyişdirmə.
 * Sola sürüşdürmə → növbəti, sağa sürüşdürmə → əvvəlki səhifə.
 */
export function useViewSwipe({
  enabled,
  onSwipeLeft,
  onSwipeRight,
}: ViewSwipeOptions) {
  const slide = useRef(new Animated.Value(0)).current;
  const active = useRef(enabled);
  active.current = enabled;
  const handlers = useRef({ onSwipeLeft, onSwipeRight });
  handlers.current = { onSwipeLeft, onSwipeRight };

  const responder = useMemo(
    () =>
      PanResponder.create({
        // Yalnız üfüqi hərəkəti özümüz götürək; şaquli scroll ScrollView-də qalsın.
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          active.current &&
          Math.abs(gesture.dx) > 10 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
        onPanResponderGrant: () => slide.setValue(0),
        onPanResponderMove: (_event, gesture) => {
          if (!active.current) return;
          slide.setValue(
            Math.max(-DRAG_LIMIT, Math.min(DRAG_LIMIT, gesture.dx)),
          );
        },
        onPanResponderRelease: (_event, gesture) => {
          const farEnough = Math.abs(gesture.dx) >= DISTANCE;
          const fastEnough =
            Math.abs(gesture.vx) > 0.5 && Math.abs(gesture.dx) > 20;
          const horizontal = Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2;

          if (!active.current || !horizontal || (!farEnough && !fastEnough)) {
            Animated.spring(slide, {
              toValue: 0,
              useNativeDriver: true,
            }).start();
            return;
          }

          const toLeft = gesture.dx < 0;
          Animated.timing(slide, {
            toValue: toLeft ? -DRAG_LIMIT : DRAG_LIMIT,
            duration: 110,
            useNativeDriver: true,
          }).start(({ finished }) => {
            if (!finished) return;
            slide.setValue(toLeft ? DRAG_LIMIT : -DRAG_LIMIT);
            if (toLeft) handlers.current.onSwipeLeft();
            else handlers.current.onSwipeRight();
            Animated.timing(slide, {
              toValue: 0,
              duration: 180,
              useNativeDriver: true,
            }).start();
          });
        },
        onPanResponderTerminate: () => {
          Animated.spring(slide, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [slide],
  );

  return { slide, panHandlers: responder.panHandlers };
}
