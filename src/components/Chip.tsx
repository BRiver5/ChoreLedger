import { Text, View } from "react-native";
import { useTheme } from "../theme";
import { PressableScale } from "./PressableScale";

type Props = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  color?: string;
  icon?: React.ReactNode;
};

// Preset picker chip — used everywhere a value should be one tap instead of
// free text (favor type, person picker in Log Favor).
export function Chip({ label, selected, onPress, color, icon }: Props) {
  const theme = useTheme();
  const fill = color ?? theme.colors.accent;
  return (
    <PressableScale
      onPress={onPress}
      style={{
        borderRadius: theme.radius.pill,
        paddingVertical: theme.spacing.sm,
        paddingHorizontal: theme.spacing.lg,
        backgroundColor: selected ? fill : theme.colors.surfaceAlt,
        borderWidth: selected ? 0 : 1,
        borderColor: theme.colors.border,
        flexDirection: "row",
        alignItems: "center",
        gap: theme.spacing.xs,
      }}
    >
      {icon ? <View>{icon}</View> : null}
      <Text style={{ color: selected ? theme.colors.onAccent : theme.colors.ink, ...theme.typography.label }}>{label}</Text>
    </PressableScale>
  );
}
