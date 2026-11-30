import { useEffect, useRef } from "react";
import { PenLine } from "lucide-react-native";
import { Animated, StyleSheet, View } from "react-native";
import { theme } from "@/constants/theme";
import { useKeyboardOffset } from "@/hooks/useKeyboardOffset";
import { CircleButton } from "./CircleButton";
import { SearchPill } from "./SearchPill";

type BottomBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  onCreate: () => void;
  createLabel: string;
};

export function BottomBar({ query, onQueryChange, onCreate, createLabel }: BottomBarProps) {
  const keyboardOffset = useKeyboardOffset();
  const bottom = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.timing(bottom, {
      toValue: 16 + keyboardOffset,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }, [bottom, keyboardOffset]);

  return (
    <Animated.View style={[styles.bar, { bottom }]}>
      <SearchPill value={query} onChange={onQueryChange} />
      <CircleButton label={createLabel} onPress={onCreate} size={56}>
        <PenLine size={22} color={theme.colors.textPrimary} strokeWidth={1.6} />
      </CircleButton>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: theme.spacing.screen,
    right: theme.spacing.screen,
    bottom: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
});
