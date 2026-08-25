import { Text, View } from "react-native";
import { ArrowRight } from "lucide-react-native";
import { useTheme } from "../theme";
import { PersonAvatar } from "./PersonAvatar";
import { Card } from "./Card";

type Person = { name: string; colorIndex: number };

// One pairwise balance line: "{from} owes {to} N favors".
export function BalanceRow({ from, to, amount }: { from: Person; to: Person; amount: number }) {
  const theme = useTheme();
  return (
    <Card style={{ flexDirection: "row", alignItems: "center", marginBottom: theme.spacing.sm }}>
      <PersonAvatar name={from.name} colorIndex={from.colorIndex} size={36} />
      <Text numberOfLines={1} style={{ color: theme.colors.ink, ...theme.typography.body, marginLeft: theme.spacing.sm, flex: 1 }}>
        {from.name}
      </Text>
      <ArrowRight size={16} color={theme.colors.inkMuted} style={{ marginHorizontal: theme.spacing.xs }} />
      <Text numberOfLines={1} style={{ color: theme.colors.ink, ...theme.typography.body, marginRight: theme.spacing.sm, flex: 1, textAlign: "right" }}>
        {to.name}
      </Text>
      <PersonAvatar name={to.name} colorIndex={to.colorIndex} size={36} />
      <View
        style={{
          marginLeft: theme.spacing.md,
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs / 2,
        }}
      >
        <Text style={{ color: theme.colors.accent, ...theme.typography.label }}>{amount}</Text>
      </View>
    </Card>
  );
}
