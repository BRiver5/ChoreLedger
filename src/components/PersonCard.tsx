import { Text, View } from "react-native";
import { useTheme } from "../theme";
import { Card } from "./Card";
import { PressableScale } from "./PressableScale";
import { PersonAvatar } from "./PersonAvatar";

// Household member card for the Home segment: avatar, name, and their
// overall net position (owed to them minus what they owe, across everyone).
// Tapping jumps to History filtered to this person — real interactivity, not
// a decorative press.
export function PersonCard({
  name,
  colorIndex,
  netPosition,
  onPress,
}: {
  name: string;
  colorIndex: number;
  netPosition: number;
  onPress: () => void;
}) {
  const theme = useTheme();
  const rounded = Math.round(netPosition * 10) / 10;
  const label = rounded > 0 ? `Owed ${rounded} favor${rounded === 1 ? "" : "s"}` : rounded < 0 ? `Owes ${Math.abs(rounded)} favor${Math.abs(rounded) === 1 ? "" : "s"}` : "All settled up";
  const color = rounded > 0 ? theme.colors.success : rounded < 0 ? theme.colors.danger : theme.colors.inkMuted;

  return (
    <PressableScale onPress={onPress}>
      <Card style={{ flexDirection: "row", alignItems: "center", marginBottom: theme.spacing.md }}>
        <PersonAvatar name={name} colorIndex={colorIndex} size={52} />
        <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
          <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle }}>{name}</Text>
          <Text style={{ color, ...theme.typography.body, marginTop: theme.spacing.xs / 2 }}>{label}</Text>
        </View>
      </Card>
    </PressableScale>
  );
}
