import { Text, View } from "react-native";
import { colorForPersonIndex, initials } from "../theme/personColors";

type Props = {
  name: string;
  colorIndex: number;
  size?: number;
  ringColor?: string;
};

export function PersonAvatar({ name, colorIndex, size = 44, ringColor }: Props) {
  const color = colorForPersonIndex(colorIndex);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: ringColor ? 2 : 0,
        borderColor: ringColor,
      }}
    >
      <Text style={{ color: "#FFFFFF", fontSize: size * 0.36, fontWeight: "700" }}>{initials(name)}</Text>
    </View>
  );
}
