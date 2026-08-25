import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { ArrowRight } from "lucide-react-native";
import { useTheme } from "../theme";
import { PersonAvatar } from "./PersonAvatar";
import { PrimaryButton } from "./PrimaryButton";
import { SuccessBurst } from "./SuccessBurst";
import { haptics } from "../services/haptics";

type Person = { name: string; colorIndex: number };

type Props = {
  a: Person;
  b: Person;
  c: Person;
  amountAB: number;
  amountBC: number;
  amount: number;
  // Persists the reroute (writes the synthetic ledger rows) — called once the
  // collapse-and-merge animation finishes, so the DB write lines up with the
  // moment the new direct arrow has fully appeared, not before.
  onSimplify: () => Promise<void>;
  // Called after the SuccessBurst payoff finishes — the parent removes this
  // suggestion from the list / refetches balances.
  onDone: () => void;
};

type Phase = "idle" | "merging" | "committing" | "burst";

// The signature widget: ONE detected 2-hop chain (A owes B, B owes C), shown
// as three avatars with two labeled arrows, collapsed by a single tap into
// one direct A -> C arrow. Deliberately not a static report of a whole-group
// transfer graph (that's FairSplit's SettlementFlow) and not a literal
// custody trail of one object (LendShelf's CustodyChain) — this is a
// discrete, animated, tap-to-resolve action tied to one specific chain.
export function ChainMerge({ a, b, c, amountAB, amountBC, amount, onSimplify, onDone }: Props) {
  const theme = useTheme();
  const [phase, setPhase] = useState<Phase>("idle");

  const oldOpacity = useSharedValue(1);
  const bScale = useSharedValue(1);
  const newOpacity = useSharedValue(0);
  const newScale = useSharedValue(0.7);

  const oldRowStyle = useAnimatedStyle(() => ({ opacity: oldOpacity.value }));
  const bAvatarStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bScale.value }],
    opacity: bScale.value,
  }));
  const newRowStyle = useAnimatedStyle(() => ({
    opacity: newOpacity.value,
    transform: [{ scale: newScale.value }],
  }));

  function commit() {
    setPhase("committing");
    onSimplify().then(() => setPhase("burst"));
  }

  function handleSimplify() {
    if (phase !== "idle") return;
    haptics.press();
    setPhase("merging");
    oldOpacity.value = withTiming(0, { duration: theme.motion.duration.slow });
    bScale.value = withTiming(0, { duration: theme.motion.duration.slow }, (finished) => {
      if (finished) runOnJS(commit)();
    });
  }

  useEffect(() => {
    if (phase !== "committing") return;
    newOpacity.value = withTiming(1, { duration: theme.motion.duration.slow });
    newScale.value = withTiming(1, { duration: theme.motion.duration.slow });
  }, [phase]);

  return (
    <View>
      <View style={{ height: 100 }}>
        <Animated.View
          style={[
            oldRowStyle,
            { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
          ]}
        >
          <PersonColumn person={a} />
          <ArrowColumn amount={amountAB} />
          <Animated.View style={bAvatarStyle}>
            <PersonColumn person={b} />
          </Animated.View>
          <ArrowColumn amount={amountBC} />
          <PersonColumn person={c} />
        </Animated.View>

        <Animated.View
          style={[
            newRowStyle,
            { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" },
          ]}
        >
          <PersonColumn person={a} />
          <ArrowColumn amount={amount} highlight />
          <PersonColumn person={c} />
        </Animated.View>
      </View>

      {phase === "burst" ? (
        <View style={{ alignItems: "center", paddingVertical: theme.spacing.sm }}>
          <SuccessBurst visible size={56} onDone={onDone} />
          <Text style={{ color: theme.colors.success, ...theme.typography.label, marginTop: theme.spacing.xs }}>Simplified!</Text>
        </View>
      ) : (
        <PrimaryButton
          label={phase === "idle" ? "Simplify" : "Simplifying..."}
          onPress={handleSimplify}
          disabled={phase !== "idle"}
        />
      )}
    </View>
  );
}

function PersonColumn({ person }: { person: Person }) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: "center", width: 64 }}>
      <PersonAvatar name={person.name} colorIndex={person.colorIndex} size={48} />
      <Text numberOfLines={1} style={{ color: theme.colors.ink, ...theme.typography.caption, marginTop: theme.spacing.xs }}>
        {person.name}
      </Text>
    </View>
  );
}

function ArrowColumn({ amount, highlight }: { amount: number; highlight?: boolean }) {
  const theme = useTheme();
  return (
    <View style={{ alignItems: "center", flex: 1, paddingTop: theme.spacing.sm }}>
      <ArrowRight size={highlight ? 26 : 20} color={highlight ? theme.colors.accent : theme.colors.inkMuted} />
      <Text
        style={{
          color: highlight ? theme.colors.accent : theme.colors.inkMuted,
          ...theme.typography.label,
          marginTop: theme.spacing.xs,
        }}
      >
        {amount}
      </Text>
    </View>
  );
}
