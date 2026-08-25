import { Text } from "react-native";
import { useTheme } from "../theme";
import { PressableScale } from "./PressableScale";
import { PersonAvatar } from "./PersonAvatar";

type Props = {
  name: string;
  colorIndex: number;
  selected?: boolean;
  onPress: () => void;
};

// Selectable person chip — avatar + name, one tap. Used for doer/beneficiary
// pickers in Log Favor and the person filter in History, so a person is
// always picked from the fixed household list, never typed as free text per
// log entry (names are typed once, when the person is first added).
export function PersonChip({ name, colorIndex, selected, onPress }: Props) {
  const theme = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: theme.spacing.xs,
        borderRadius: theme.radius.pill,
        paddingVertical: theme.spacing.xs,
        paddingRight: theme.spacing.md,
        paddingLeft: theme.spacing.xs,
        backgroundColor: selected ? theme.colors.accent : theme.colors.surfaceAlt,
        borderWidth: selected ? 0 : 1,
        borderColor: theme.colors.border,
      }}
    >
      <PersonAvatar name={name} colorIndex={colorIndex} size={28} />
      <Text style={{ color: selected ? theme.colors.onAccent : theme.colors.ink, ...theme.typography.label }}>{name}</Text>
    </PressableScale>
  );
}
