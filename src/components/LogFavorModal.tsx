import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useTheme } from "../theme";
import { FormModal } from "./FormModal";
import { FormField } from "./FormField";
import { Chip } from "./Chip";
import { PersonChip } from "./PersonChip";
import { PrimaryButton } from "./PrimaryButton";
import { FavorTypeIcon } from "./FavorTypeIcon";
import { addFavor } from "../data/favors";
import type { Person } from "../data/people";
import { FAVOR_TYPES, type FavorTypeId } from "../lib/favorTypes";
import { FAVOR_TYPE_COLORS } from "../theme/favorTypeColors";
import { todayIso } from "../lib/dates";
import { formatShort } from "../lib/dates";

// The explicit-trigger "Log Favor" modal — the only way a favor enters the
// ledger. Doer and beneficiary are picked from the fixed household list
// (avatar chips), never typed — that per-entry free-text is exactly what the
// portfolio's preset-input rule exists to avoid.
export function LogFavorModal({
  visible,
  people,
  onClose,
  onSaved,
}: {
  visible: boolean;
  people: Person[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const theme = useTheme();
  const [doerId, setDoerId] = useState<string | null>(null);
  const [beneficiaryId, setBeneficiaryId] = useState<string | null>(null);
  const [favorType, setFavorType] = useState<FavorTypeId>(FAVOR_TYPES[0].id);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setDoerId(people[0]?.id ?? null);
    setBeneficiaryId(people[1]?.id ?? people[0]?.id ?? null);
    setFavorType(FAVOR_TYPES[0].id);
    setNote("");
    setError("");
    setSaving(false);
  }, [visible, people]);

  async function submit() {
    if (!doerId || !beneficiaryId) return setError("Add at least two people first.");
    if (doerId === beneficiaryId) return setError("Doer and beneficiary must be different people.");

    setSaving(true);
    await addFavor({ doerId, beneficiaryId, favorType, note });
    setSaving(false);
    onSaved();
  }

  return (
    <FormModal visible={visible} title="Log Favor" onClose={onClose}>
      <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle, marginBottom: theme.spacing.sm }}>Who did the favor?</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.xs, marginBottom: theme.spacing.lg }}>
        {people.map((p) => (
          <PersonChip key={p.id} name={p.name} colorIndex={p.colorIndex} selected={doerId === p.id} onPress={() => setDoerId(p.id)} />
        ))}
      </View>

      <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle, marginBottom: theme.spacing.sm }}>Who was it for?</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.xs, marginBottom: theme.spacing.lg }}>
        {people.map((p) => (
          <PersonChip key={p.id} name={p.name} colorIndex={p.colorIndex} selected={beneficiaryId === p.id} onPress={() => setBeneficiaryId(p.id)} />
        ))}
      </View>

      <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle, marginBottom: theme.spacing.sm }}>What kind of favor?</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.xs, marginBottom: theme.spacing.lg }}>
        {FAVOR_TYPES.map((t) => (
          <Chip
            key={t.id}
            label={t.label}
            selected={favorType === t.id}
            onPress={() => setFavorType(t.id)}
            color={FAVOR_TYPE_COLORS[t.id]}
            icon={<FavorTypeIcon type={t.id} size={14} color={favorType === t.id ? theme.colors.onAccent : theme.colors.ink} />}
          />
        ))}
      </View>

      <FormField label="Note (optional)" value={note} onChangeText={setNote} placeholder="Details worth remembering..." multiline />

      <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption, marginBottom: theme.spacing.lg }}>
        Date: {formatShort(new Date(todayIso()))} (today)
      </Text>

      {error ? <Text style={{ color: theme.colors.danger, ...theme.typography.caption, marginBottom: theme.spacing.md }}>{error}</Text> : null}

      <PrimaryButton label={saving ? "Saving..." : "Log Favor"} onPress={submit} disabled={saving || people.length < 2} />
    </FormModal>
  );
}
