import { Text, View } from "react-native";
import { Merge } from "lucide-react-native";
import { useTheme } from "../theme";
import { Card } from "./Card";
import { formatShort } from "../lib/dates";

// A single ChainMerge "Simplify" event, shown as ONE unified History row —
// even though it's persisted as three synthetic favor_logs rows under the
// hood (see src/data/settlements.ts), the user only ever did one action.
export function SettlementLogRow({
  aName,
  bName,
  cName,
  amount,
  createdAt,
}: {
  aName: string;
  bName: string;
  cName: string;
  amount: number;
  createdAt: string;
}) {
  const theme = useTheme();
  return (
    <Card style={{ flexDirection: "row", alignItems: "flex-start", marginBottom: theme.spacing.sm }}>
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          backgroundColor: theme.colors.surfaceAlt,
          alignItems: "center",
          justifyContent: "center",
          marginRight: theme.spacing.sm,
        }}
      >
        <Merge size={16} color={theme.colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.colors.ink, ...theme.typography.body }}>Chain simplified</Text>
        <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption, marginTop: theme.spacing.xs / 2 }}>
          {aName} now settles directly with {cName} (was routed through {bName}) · {formatShort(new Date(createdAt))}
        </Text>
      </View>
      <View style={{ backgroundColor: theme.colors.surfaceAlt, borderRadius: theme.radius.pill, paddingHorizontal: theme.spacing.sm, paddingVertical: 2 }}>
        <Text style={{ color: theme.colors.accent, ...theme.typography.label }}>{amount}</Text>
      </View>
    </Card>
  );
}
