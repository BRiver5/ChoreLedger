import { Text, TextInput, View, type KeyboardTypeOptions } from "react-native";
import { useTheme } from "../theme";

type Props = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
};

export function FormField({ label, value, onChangeText, placeholder, keyboardType, multiline }: Props) {
  const theme = useTheme();
  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <Text style={{ color: theme.colors.inkMuted, ...theme.typography.label, marginBottom: theme.spacing.xs }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.inkFaint}
        keyboardType={keyboardType}
        multiline={multiline}
        style={{
          borderWidth: 1,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          color: theme.colors.ink,
          minHeight: multiline ? 72 : undefined,
          textAlignVertical: multiline ? "top" : "center",
          ...theme.typography.body,
        }}
      />
    </View>
  );
}
