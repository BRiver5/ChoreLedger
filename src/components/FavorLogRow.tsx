import { Text, View } from "react-native";
import { useTheme } from "../theme";
import { Card } from "./Card";
import { FavorTypeIcon } from "./FavorTypeIcon";
import { favorTypeLabel, type FavorTypeId } from "../lib/favorTypes";
import { formatShort } from "../lib/dates";

// One real logged favor. Settlement events (ChainMerge "Simplify") are a
// separate row type — see SettlementLogRow — even though both are stored in
// the same favor_logs table under the hood.
export function FavorLogRow({
  doerName,
  beneficiaryName,
  favorType,
  note,
  occurredOn,
}: {
  doerName: string;
  beneficiaryName: string;
  favorType: FavorTypeId;
  note: string | null;
  occurredOn: string;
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
        <FavorTypeIcon type={favorType} size={16} color={theme.colors.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.colors.ink, ...theme.typography.body }}>
          {doerName} did a favor for {beneficiaryName}
        </Text>
        <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption, marginTop: theme.spacing.xs / 2 }}>
          {favorTypeLabel(favorType)} · {formatShort(new Date(occurredOn))}
        </Text>
        {note ? (
          <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption, marginTop: theme.spacing.xs / 2, fontStyle: "italic" }}>{note}</Text>
        ) : null}
      </View>
    </Card>
  );
}
