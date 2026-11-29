import { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "@/constants/theme";

export type AppView = "notes" | "tasks";

type SegmentedControlProps = {
  value: AppView;
  onChange: (value: AppView) => void;
};

const WIDTH = 184;
const THUMB = (WIDTH - 8) / 2;

export function SegmentedControl({ value, onChange }: SegmentedControlProps) {
  const slide = useRef(new Animated.Value(value === "tasks" ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(slide, {
      toValue: value === "tasks" ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [value, slide]);

  const translateX = slide.interpolate({
    inputRange: [0, 1],
    outputRange: [0, THUMB],
  });

  return (
    <View style={styles.container} accessibilityRole="tablist">
      <Animated.View style={[styles.thumb, { transform: [{ translateX }] }]} />
      <Pressable
        style={styles.segment}
        onPress={() => onChange("notes")}
        accessibilityRole="tab"
        accessibilityState={{ selected: value === "notes" }}
      >
        <Text style={[styles.label, value === "notes" && styles.labelActive]}>
          Notes
        </Text>
      </Pressable>
      <Pressable
        style={styles.segment}
        onPress={() => onChange("tasks")}
        accessibilityRole="tab"
        accessibilityState={{ selected: value === "tasks" }}
      >
        <Text style={[styles.label, value === "tasks" && styles.labelActive]}>
          Tasks
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: WIDTH,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.surface,
    flexDirection: "row",
    padding: 4,
    overflow: "hidden",
  },
  thumb: {
    position: "absolute",
    left: 4,
    top: 4,
    width: THUMB,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.surfaceElevated,
  },
  segment: { flex: 1, alignItems: "center", justifyContent: "center" },
  label: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: "500" },
  labelActive: { color: theme.colors.textPrimary, fontWeight: "700" },
});
