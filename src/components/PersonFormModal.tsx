import { useEffect, useState } from "react";
import { Text } from "react-native";
import { useTheme } from "../theme";
import { FormModal } from "./FormModal";
import { FormField } from "./FormField";
import { PrimaryButton } from "./PrimaryButton";
import { addPerson, renamePerson, type Person } from "../data/people";

// Explicit-trigger modal for adding or renaming a household member — the
// only place a person's name is ever typed as free text (once, at creation),
// unlike every other entry point in the app which picks people from chips.
export function PersonFormModal({
  visible,
  person,
  onClose,
  onSaved,
}: {
  visible: boolean;
  person?: Person | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const theme = useTheme();
  const isEdit = !!person;
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(person?.name ?? "");
    setError("");
    setSaving(false);
  }, [visible, person]);

  async function submit() {
    if (!name.trim()) return setError("Give this person a name.");
    setSaving(true);
    if (isEdit && person) {
      await renamePerson(person.id, name);
    } else {
      await addPerson(name);
    }
    setSaving(false);
    onSaved();
  }

  return (
    <FormModal visible={visible} title={isEdit ? "Rename Person" : "Add Person"} onClose={onClose}>
      <FormField label="Name" value={name} onChangeText={setName} placeholder="e.g. Jordan" />
      {error ? <Text style={{ color: theme.colors.danger, ...theme.typography.caption, marginBottom: theme.spacing.md }}>{error}</Text> : null}
      <PrimaryButton label={saving ? "Saving..." : isEdit ? "Save changes" : "Add person"} onPress={submit} disabled={saving} />
    </FormModal>
  );
}
