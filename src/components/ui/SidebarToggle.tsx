import { PanelLeft } from "lucide-react-native";
import { theme } from "@/constants/theme";
import { CircleButton } from "./CircleButton";

type SidebarToggleProps = {
  onPress: () => void;
};

export function SidebarToggle({ onPress }: SidebarToggleProps) {
  return (
    <CircleButton label="Qovluqları aç" onPress={onPress}>
      <PanelLeft size={20} color={theme.colors.textPrimary} strokeWidth={1.6} />
    </CircleButton>
  );
}
