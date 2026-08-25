import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, Pencil, Trash2, UserPlus } from "lucide-react-native";
import { useTheme } from "../src/theme";
import { PressableScale } from "../src/components/PressableScale";
import { Card } from "../src/components/Card";
import { SecondaryButton } from "../src/components/SecondaryButton";
import { EmptyState } from "../src/components/EmptyState";
import { PersonAvatar } from "../src/components/PersonAvatar";
import { PersonFormModal } from "../src/components/PersonFormModal";
import { listPeople, deletePerson, type Person } from "../src/data/people";

export default function SettingsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [people, setPeople] = useState<Person[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);

  const load = useCallback(() => {
    listPeople().then(setPeople);
  }, []);

  useFocusEffect(load);

  function confirmDelete(person: Person) {
    Alert.alert(
      "Remove person?",
      `This also deletes every favor logged with ${person.name} as doer or beneficiary. This can't be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            await deletePerson(person.id);
            load();
          },
        },
      ]
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingTop: insets.top + theme.spacing.md, paddingHorizontal: theme.spacing.lg, marginBottom: theme.spacing.md }}>
        <PressableScale onPress={() => router.back()} style={{ padding: theme.spacing.xs, marginRight: theme.spacing.sm }}>
          <ChevronLeft size={24} color={theme.colors.ink} />
        </PressableScale>
        <Text style={{ color: theme.colors.ink, ...theme.typography.title }}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.xl }} showsVerticalScrollIndicator={false}>
        <Text style={{ color: theme.colors.ink, ...theme.typography.subtitle, marginBottom: theme.spacing.sm }}>Household members</Text>

        {people.length === 0 ? (
          <EmptyState title="No one added yet" description="Add the people in your household to start logging favors." />
        ) : (
          people.map((p) => (
            <Card key={p.id} style={{ flexDirection: "row", alignItems: "center", marginBottom: theme.spacing.sm }}>
              <PersonAvatar name={p.name} colorIndex={p.colorIndex} size={40} />
              <Text style={{ color: theme.colors.ink, ...theme.typography.body, flex: 1, marginLeft: theme.spacing.md }}>{p.name}</Text>
              <PressableScale onPress={() => setEditingPerson(p)} style={{ padding: theme.spacing.sm }}>
                <Pencil size={18} color={theme.colors.inkMuted} />
              </PressableScale>
              <PressableScale onPress={() => confirmDelete(p)} style={{ padding: theme.spacing.sm }}>
                <Trash2 size={18} color={theme.colors.danger} />
              </PressableScale>
            </Card>
          ))
        )}

        <View style={{ marginTop: theme.spacing.md, marginBottom: theme.spacing.xl }}>
          <SecondaryButton label="Add Person" onPress={() => setModalVisible(true)} />
        </View>

        <Card>
          <Text style={{ color: theme.colors.inkMuted, ...theme.typography.caption }}>
            ChoreLedger tracks favors, not money. Balances are counted in favors — one dish-washing cancels one dog-walk. This is not a bill-splitting or
            payment app.
          </Text>
        </Card>
      </ScrollView>

      <PersonFormModal
        visible={modalVisible || !!editingPerson}
        person={editingPerson}
        onClose={() => {
          setModalVisible(false);
          setEditingPerson(null);
        }}
        onSaved={() => {
          setModalVisible(false);
          setEditingPerson(null);
          load();
        }}
      />
    </View>
  );
}
