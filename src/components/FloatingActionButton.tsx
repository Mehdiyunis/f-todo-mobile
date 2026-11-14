import { Pressable, StyleSheet, Text } from "react-native";

type FloatingActionButtonProps = {
  onPress: () => void;
};

export function FloatingActionButton({ onPress }: FloatingActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Yeni todo yarat"
      style={styles.button}
      onPress={onPress}
    >
      <Text style={styles.symbol}>+</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    right: 22,
    bottom: 22,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#687b5d",
    alignItems: "center",
    justifyContent: "center",
    elevation: 6,
    shadowColor: "#292d26",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 5,
  },
  symbol: {
    color: "#fff",
    fontSize: 34,
    fontWeight: "300",
    lineHeight: 38,
    marginTop: -3,
  },
});
