import { Text, View } from "react-native";
import { Merge } from "lucide-react-native";
import { useTheme } from "../theme";
import { Card } from "./Card";
import { FavorTypeIcon } from "./FavorTypeIcon";
import { favorTypeLabel, type FavorTypeId } from "../lib/favorTypes";
import { formatShort } from "../lib/dates";

export function FavorLogRow({
  doerName,
  beneficiaryName,
  favorType,
  kind,
  weight,
  note,
  occurredOn,
}: {
  doerName: string;
  beneficiaryName: string;
  favorType: FavorTypeId;
  kind: "favor" | "settlement";
  weight: number;
  note: string | null;
  occurredOn: string;
}) {
  const theme = useTheme();
  const isSettlement = kind === "settlement";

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
        {isSettlement ? <Merge size={16} color={theme.colors.accent} /> : <FavorTypeIcon type={favorType} size={16} color={theme.colors.ink} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.colors.ink, ...theme.typography.body }}>
          {isSettlement ? "Chain simplified" : `${doerName} did a favor for ${beneficiaryName}`}
        </Text>
        <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption, marginTop: theme.spacing.xs / 2 }}>
          {isSettlement ? note : `${favorTypeLabel(favorType)} · ${formatShort(new Date(occurredOn))}`}
        </Text>
        {!isSettlement && note ? (
          <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption, marginTop: theme.spacing.xs / 2, fontStyle: "italic" }}>{note}</Text>
        ) : null}
      </View>
      {weight > 1 ? (
        <View style={{ backgroundColor: theme.colors.surfaceAlt, borderRadius: theme.radius.pill, paddingHorizontal: theme.spacing.sm, paddingVertical: 2 }}>
          <Text style={{ color: theme.colors.accent, ...theme.typography.label }}>{weight}</Text>
        </View>
      ) : null}
    </Card>
  );
}
