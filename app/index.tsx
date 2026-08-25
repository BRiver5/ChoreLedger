import { useCallback, useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown } from "react-native-reanimated";
import { BarChart3, Settings as SettingsIcon, Sparkles } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { staggerDelay } from "../src/theme/motion";
import { PressableScale } from "../src/components/PressableScale";
import { PrimaryButton } from "../src/components/PrimaryButton";
import { EmptyState } from "../src/components/EmptyState";
import { PersonCard } from "../src/components/PersonCard";
import { PersonChip } from "../src/components/PersonChip";
import { Chip } from "../src/components/Chip";
import { BalanceRow } from "../src/components/BalanceRow";
import { ChainMerge } from "../src/components/ChainMerge";
import { FavorLogRow } from "../src/components/FavorLogRow";
import { SettlementLogRow } from "../src/components/SettlementLogRow";
import { LogFavorModal } from "../src/components/LogFavorModal";
import { SuccessBurst } from "../src/components/SuccessBurst";
import { listPeople, type Person } from "../src/data/people";
import { listFavorLogs, listFavorEntriesForBalances, type FavorLog } from "../src/data/favors";
import { recordSettlementChain, listSettlements, type SettlementRecord } from "../src/data/settlements";
import { computeNetBalances, getAllNetPositions, type Balance } from "../src/lib/balances";
import { findSettlementChains, type SettlementChain } from "../src/lib/settlementChains";

type Segment = "home" | "balances" | "history";

// A unified History row — either a real logged favor, or one ChainMerge
// "Simplify" event. Both are persisted differently under the hood (a
// settlement writes THREE synthetic favor_logs rows so balance math stays
// correct, see src/data/settlements.ts) but the user only ever did ONE
// action, so History must show exactly one card per settlement, not three.
type HistoryItem =
  | { id: string; createdAt: string; kind: "favor"; log: FavorLog }
  | { id: string; createdAt: string; kind: "settlement"; record: SettlementRecord };

export default function LedgerScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [segment, setSegment] = useState<Segment>("home");
  const [people, setPeople] = useState<Person[]>([]);
  const [logs, setLogs] = useState<FavorLog[]>([]);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [logModalVisible, setLogModalVisible] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<string | null>(null);
  const [burstVisible, setBurstVisible] = useState(false);

  const load = useCallback(() => {
    listPeople().then(setPeople);
    listFavorLogs().then(setLogs);
    listSettlements().then(setSettlements);
    listFavorEntriesForBalances().then((entries) => setBalances(computeNetBalances(entries)));
  }, []);

  useFocusEffect(load);

  const personById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const netPositions = useMemo(() => getAllNetPositions(people.map((p) => p.id), balances), [people, balances]);
  const chains = useMemo(() => findSettlementChains(balances), [balances]);

  const historyItems: HistoryItem[] = useMemo(() => {
    const favorItems: HistoryItem[] = logs
      .filter((l) => l.kind === "favor")
      .map((l) => ({ id: l.id, createdAt: l.createdAt, kind: "favor" as const, log: l }));
    const settlementItems: HistoryItem[] = settlements.map((s) => ({
      id: s.id,
      createdAt: s.createdAt,
      kind: "settlement" as const,
      record: s,
    }));
    return [...favorItems, ...settlementItems].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [logs, settlements]);

  const filteredHistory = historyFilter
    ? historyItems.filter((item) =>
        item.kind === "favor"
          ? item.log.doerId === historyFilter || item.log.beneficiaryId === historyFilter
          : item.record.aId === historyFilter || item.record.bId === historyFilter || item.record.cId === historyFilter
      )
    : historyItems;

  async function handleSimplify(chain: SettlementChain) {
    const a = personById.get(chain.aId);
    const b = personById.get(chain.bId);
    const c = personById.get(chain.cId);
    if (!a || !b || !c) return;
    await recordSettlementChain(chain, { aName: a.name, bName: b.name, cName: c.name });
    load();
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: insets.top + theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.sm,
        }}
      >
        <Text style={{ color: theme.colors.ink, ...theme.typography.title }}>ChoreLedger</Text>
        <View style={{ flexDirection: "row", gap: theme.spacing.sm }}>
          <PressableScale
            onPress={() => router.push("/stats")}
            style={{ padding: theme.spacing.sm, backgroundColor: theme.colors.surfaceAlt, borderRadius: theme.radius.pill }}
          >
            <BarChart3 size={20} color={theme.colors.ink} />
          </PressableScale>
          <PressableScale
            onPress={() => router.push("/settings")}
            style={{ padding: theme.spacing.sm, backgroundColor: theme.colors.surfaceAlt, borderRadius: theme.radius.pill }}
          >
            <SettingsIcon size={20} color={theme.colors.ink} />
          </PressableScale>
        </View>
      </View>

      <View style={{ flexDirection: "row", paddingHorizontal: theme.spacing.lg, gap: theme.spacing.xs, marginBottom: theme.spacing.sm }}>
        {(["home", "balances", "history"] as Segment[]).map((s) => (
          <PressableScale key={s} onPress={() => setSegment(s)} style={{ flex: 1 }}>
            <View
              style={{
                paddingVertical: theme.spacing.sm,
                borderRadius: theme.radius.pill,
                alignItems: "center",
                backgroundColor: segment === s ? theme.colors.accent : theme.colors.surfaceAlt,
              }}
            >
              <Text style={{ color: segment === s ? theme.colors.onAccent : theme.colors.ink, ...theme.typography.label }}>
                {s === "home" ? "Home" : s === "balances" ? "Balances" : "History"}
                {s === "balances" && chains.length > 0 ? ` (${chains.length})` : ""}
              </Text>
            </View>
          </PressableScale>
        ))}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        {segment === "home" ? (
          people.length === 0 ? (
            <EmptyState title="No household members yet" description="Add people in Settings, then log your first favor." />
          ) : (
            people.map((p, i) => (
              <Animated.View key={p.id} entering={FadeInDown.delay(staggerDelay(i)).duration(400)}>
                <PersonCard
                  name={p.name}
                  colorIndex={p.colorIndex}
                  netPosition={netPositions[p.id] ?? 0}
                  onPress={() => {
                    setHistoryFilter(p.id);
                    setSegment("history");
                  }}
                />
              </Animated.View>
            ))
          )
        ) : null}

        {segment === "balances" ? (
          <>
            {chains.length > 0 ? (
              <View style={{ marginBottom: theme.spacing.lg }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: theme.spacing.xs, marginBottom: theme.spacing.sm }}>
                  <Sparkles size={16} color={theme.colors.accent} />
                  <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle }}>Settlement suggestions</Text>
                </View>
                {chains.map((chain, i) => {
                  const a = personById.get(chain.aId);
                  const b = personById.get(chain.bId);
                  const c = personById.get(chain.cId);
                  if (!a || !b || !c) return null;
                  const amountAB = balances.find((bal) => bal.fromId === chain.aId && bal.toId === chain.bId)?.amount ?? chain.amount;
                  const amountBC = balances.find((bal) => bal.fromId === chain.bId && bal.toId === chain.cId)?.amount ?? chain.amount;
                  return (
                    <Animated.View key={`${chain.aId}-${chain.bId}-${chain.cId}`} entering={FadeInDown.delay(staggerDelay(i)).duration(400)}>
                      <View
                        style={{
                          backgroundColor: theme.colors.surface,
                          borderRadius: theme.radius.lg,
                          padding: theme.spacing.lg,
                          marginBottom: theme.spacing.md,
                          shadowColor: "#000",
                          shadowOpacity: 0.06,
                          shadowRadius: 8,
                          shadowOffset: { width: 0, height: 2 },
                          elevation: 2,
                        }}
                      >
                        <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption, marginBottom: theme.spacing.sm }}>
                          {a.name} can settle directly with {c.name} instead of going through {b.name}.
                        </Text>
                        <ChainMerge
                          a={{ name: a.name, colorIndex: a.colorIndex }}
                          b={{ name: b.name, colorIndex: b.colorIndex }}
                          c={{ name: c.name, colorIndex: c.colorIndex }}
                          amountAB={amountAB}
                          amountBC={amountBC}
                          amount={chain.amount}
                          onSimplify={() => handleSimplify(chain)}
                          onDone={load}
                        />
                      </View>
                    </Animated.View>
                  );
                })}
              </View>
            ) : null}

            <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle, marginBottom: theme.spacing.sm }}>Who owes whom</Text>
            {balances.length === 0 ? (
              <EmptyState title="Everyone's settled up" description="No open favors between anyone right now." />
            ) : (
              balances.map((b, i) => {
                const from = personById.get(b.fromId);
                const to = personById.get(b.toId);
                if (!from || !to) return null;
                return (
                  <Animated.View key={`${b.fromId}-${b.toId}`} entering={FadeInDown.delay(staggerDelay(i)).duration(400)}>
                    <BalanceRow from={{ name: from.name, colorIndex: from.colorIndex }} to={{ name: to.name, colorIndex: to.colorIndex }} amount={b.amount} />
                  </Animated.View>
                );
              })
            )}
          </>
        ) : null}

        {segment === "history" ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: theme.spacing.md }}>
              <View style={{ flexDirection: "row", gap: theme.spacing.xs }}>
                <Chip label="All" selected={historyFilter === null} onPress={() => setHistoryFilter(null)} />
                {people.map((p) => (
                  <PersonChip key={p.id} name={p.name} colorIndex={p.colorIndex} selected={historyFilter === p.id} onPress={() => setHistoryFilter(p.id)} />
                ))}
              </View>
            </ScrollView>

            {filteredHistory.length === 0 ? (
              <EmptyState title="No favors logged yet" description="Tap Log Favor below to record the first one." />
            ) : (
              filteredHistory.map((item, i) => (
                <Animated.View key={item.id} entering={FadeInDown.delay(staggerDelay(i)).duration(350)}>
                  {item.kind === "favor" ? (
                    <FavorLogRow
                      doerName={personById.get(item.log.doerId)?.name ?? "Someone"}
                      beneficiaryName={personById.get(item.log.beneficiaryId)?.name ?? "someone"}
                      favorType={item.log.favorType}
                      note={item.log.note}
                      occurredOn={item.log.occurredOn}
                    />
                  ) : (
                    <SettlementLogRow
                      aName={personById.get(item.record.aId)?.name ?? "Someone"}
                      bName={personById.get(item.record.bId)?.name ?? "someone"}
                      cName={personById.get(item.record.cId)?.name ?? "someone"}
                      amount={item.record.amount}
                      createdAt={item.record.createdAt}
                    />
                  )}
                </Animated.View>
              ))
            )}
          </>
        ) : null}
      </ScrollView>

      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.sm,
          paddingBottom: insets.bottom + theme.spacing.sm,
          backgroundColor: theme.colors.background,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
        }}
      >
        <PrimaryButton label="Log Favor" onPress={() => setLogModalVisible(true)} disabled={people.length < 2} />
      </View>

      {burstVisible ? (
        <View style={{ position: "absolute", left: 0, right: 0, top: "40%", alignItems: "center" }} pointerEvents="none">
          <SuccessBurst visible={burstVisible} onDone={() => setBurstVisible(false)} />
        </View>
      ) : null}

      <LogFavorModal
        visible={logModalVisible}
        people={people}
        onClose={() => setLogModalVisible(false)}
        onSaved={() => {
          setLogModalVisible(false);
          setBurstVisible(true);
          load();
        }}
      />
    </View>
  );
}
