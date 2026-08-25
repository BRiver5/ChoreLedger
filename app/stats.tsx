import { useCallback, useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { PressableScale } from "../src/components/PressableScale";
import { Card } from "../src/components/Card";
import { EmptyState } from "../src/components/EmptyState";
import { AnimatedCounter } from "../src/components/AnimatedCounter";
import { PersonAvatar } from "../src/components/PersonAvatar";
import { BarChart, type BarDatum } from "../src/components/BarChart";
import { DonutChart, type DonutSegment } from "../src/components/DonutChart";
import { Heatmap, type HeatmapCell } from "../src/components/Heatmap";
import { listPeople, type Person } from "../src/data/people";
import { listFavorLogs, listFavorEntriesForBalances, type FavorLog } from "../src/data/favors";
import { listSettlements, type SettlementRecord } from "../src/data/settlements";
import { computeNetBalances, getAllNetPositions } from "../src/lib/balances";
import { FAVOR_TYPES, favorTypeLabel } from "../src/lib/favorTypes";
import { FAVOR_TYPE_COLORS } from "../src/theme/favorTypeColors";
import { mixHex } from "../src/lib/color";
import { startOfWeek } from "../src/lib/dates";

export default function StatsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [people, setPeople] = useState<Person[]>([]);
  const [logs, setLogs] = useState<FavorLog[]>([]);
  const [settlementRecords, setSettlementRecords] = useState<SettlementRecord[]>([]);

  useFocusEffect(
    useCallback(() => {
      listPeople().then(setPeople);
      listFavorLogs().then(setLogs);
      listSettlements().then(setSettlementRecords);
    }, [])
  );

  const balances = useMemo(() => computeNetBalances(logs.map((l) => ({ doerId: l.doerId, beneficiaryId: l.beneficiaryId, weight: l.weight }))), [logs]);
  const netPositions = useMemo(() => getAllNetPositions(people.map((p) => p.id), balances), [people, balances]);
  const personById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  const realFavors = logs.filter((l) => l.kind === "favor");

  const header = (
    <View style={{ flexDirection: "row", alignItems: "center", paddingTop: insets.top + theme.spacing.md, paddingHorizontal: theme.spacing.lg, marginBottom: theme.spacing.md }}>
      <PressableScale onPress={() => router.back()} style={{ padding: theme.spacing.xs, marginRight: theme.spacing.sm }}>
        <ChevronLeft size={24} color={theme.colors.ink} />
      </PressableScale>
      <Text style={{ color: theme.colors.ink, ...theme.typography.title }}>Stats</Text>
    </View>
  );

  if (people.length === 0 || logs.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
        {header}
        <View style={{ paddingHorizontal: theme.spacing.lg }}>
          <EmptyState title="Nothing to show yet" description="Log a few favors between household members to see totals here." />
        </View>
      </View>
    );
  }

  // Hero 2: most helpful person — highest net-positive position.
  const mostHelpfulId = Object.entries(netPositions).sort((a, b) => b[1] - a[1])[0]?.[0];
  const mostHelpful = mostHelpfulId ? personById.get(mostHelpfulId) : undefined;
  const mostHelpfulValue = mostHelpfulId ? netPositions[mostHelpfulId] : 0;

  // BarChart — favors logged per week, last 8 weeks.
  const weekBuckets: { start: Date; count: number }[] = [];
  const thisWeekStart = startOfWeek(new Date());
  for (let i = 7; i >= 0; i--) {
    const start = new Date(thisWeekStart.getTime() - i * 7 * 86_400_000);
    weekBuckets.push({ start, count: 0 });
  }
  for (const log of realFavors) {
    const logWeekStart = startOfWeek(new Date(log.occurredOn));
    const bucket = weekBuckets.find((w) => w.start.getTime() === logWeekStart.getTime());
    if (bucket) bucket.count += 1;
  }
  const barData: BarDatum[] = weekBuckets.map((w) => ({
    label: `${w.start.getMonth() + 1}/${w.start.getDate()}`,
    value: w.count,
  }));

  // DonutChart — favors by type.
  const countsByType = new Map<string, number>();
  for (const log of realFavors) countsByType.set(log.favorType, (countsByType.get(log.favorType) ?? 0) + 1);
  const presentTypes = FAVOR_TYPES.filter((t) => (countsByType.get(t.id) ?? 0) > 0);
  const donutSegments: DonutSegment[] = presentTypes.map((t) => ({ value: countsByType.get(t.id) ?? 0, color: FAVOR_TYPE_COLORS[t.id] }));

  // Heatmap — 12 weeks (84 days) of logging activity (favors + settlements).
  // Counted from realFavors (occurredOn) + settlements (createdAt, one point
  // per ChainMerge "Simplify" action) — NOT the raw favor_logs table, which
  // holds three synthetic rows per settlement for balance math and would
  // triple-count a single Simplify tap as three days of activity.
  const countsByDay = new Map<string, number>();
  for (const log of realFavors) countsByDay.set(log.occurredOn, (countsByDay.get(log.occurredOn) ?? 0) + 1);
  for (const s of settlementRecords) {
    const day = s.createdAt.slice(0, 10);
    countsByDay.set(day, (countsByDay.get(day) ?? 0) + 1);
  }
  const today = new Date();
  const heatmapStart = new Date(today.getTime() - 83 * 86_400_000);
  const heatmapCells: HeatmapCell[] = Array.from({ length: 84 }, (_, i) => {
    const date = new Date(heatmapStart.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    return { key: date, intensity: Math.min(1, (countsByDay.get(date) ?? 0) / 3) };
  });

  // Callout — biggest single open balance + total chains simplified.
  const biggest = [...balances].sort((a, b) => b.amount - a.amount)[0];
  const biggestFrom = biggest ? personById.get(biggest.fromId) : undefined;
  const biggestTo = biggest ? personById.get(biggest.toId) : undefined;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.xxxl }}
      showsVerticalScrollIndicator={false}
    >
      {header}

      <View style={{ flexDirection: "row", gap: theme.spacing.md, marginBottom: theme.spacing.lg }}>
        <Card style={{ flex: 1, alignItems: "center" }}>
          <AnimatedCounter value={realFavors.length} style={{ ...theme.typography.title, color: theme.colors.ink }} />
          <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption, marginTop: theme.spacing.xs }}>Favors logged</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: "center" }}>
          {mostHelpful ? (
            <>
              <PersonAvatar name={mostHelpful.name} colorIndex={mostHelpful.colorIndex} size={40} />
              <Text style={{ color: theme.colors.ink, ...theme.typography.body, marginTop: theme.spacing.xs, fontWeight: "600" }}>{mostHelpful.name}</Text>
              <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption }}>
                Most helpful ({mostHelpfulValue > 0 ? `+${mostHelpfulValue}` : mostHelpfulValue})
              </Text>
            </>
          ) : (
            <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption }}>No data yet</Text>
          )}
        </Card>
      </View>

      <Card style={{ marginBottom: theme.spacing.lg }}>
        <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle, marginBottom: theme.spacing.md }}>Favors logged per week</Text>
        <BarChart data={barData} color={theme.colors.accent} />
      </Card>

      <Card style={{ marginBottom: theme.spacing.lg, alignItems: "center" }}>
        <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle, alignSelf: "flex-start", marginBottom: theme.spacing.md }}>Favors by type</Text>
        {donutSegments.length > 0 ? (
          <>
            <DonutChart segments={donutSegments} />
            <View style={{ marginTop: theme.spacing.md, width: "100%", gap: theme.spacing.xs }}>
              {presentTypes.map((t) => (
                <View key={t.id} style={{ flexDirection: "row", alignItems: "center", gap: theme.spacing.sm }}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: FAVOR_TYPE_COLORS[t.id] }} />
                  <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption, flex: 1 }}>{favorTypeLabel(t.id)}</Text>
                  <Text style={{ color: theme.colors.ink, ...theme.typography.caption }}>{countsByType.get(t.id) ?? 0}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </Card>

      <Card style={{ marginBottom: theme.spacing.lg }}>
        <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle, marginBottom: theme.spacing.md }}>Logging activity — 12 weeks</Text>
        <Heatmap
          cells={heatmapCells}
          colorForIntensity={(intensity) => (intensity === 0 ? theme.colors.surfaceAlt : mixHex(theme.colors.surfaceAlt, theme.colors.accent, 0.3 + intensity * 0.7))}
        />
      </Card>

      <Card>
        <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle, marginBottom: theme.spacing.sm }}>Highlights</Text>
        {biggest && biggestFrom && biggestTo ? (
          <Text style={{ color: theme.colors.inkMuted, ...theme.typography.body }}>
            Biggest open balance: {biggestFrom.name} owes {biggestTo.name} {biggest.amount} favor{biggest.amount === 1 ? "" : "s"}.
          </Text>
        ) : (
          <Text style={{ color: theme.colors.inkMuted, ...theme.typography.body }}>No open balances right now — everyone's settled up.</Text>
        )}
        <Text style={{ color: theme.colors.inkMuted, ...theme.typography.body, marginTop: theme.spacing.xs }}>
          Chains simplified so far: {settlementRecords.length}.
        </Text>
      </Card>
    </ScrollView>
  );
}
