import { Image, View } from "react-native";
import { colors } from "@minerva/ui-tokens";
import { MINERVA_HEAD_IMAGE } from "@/components/bold/TokenLogo";

/** The Minerva head on a big gold rounded tile. */
export function BrandTile({ size = 156 }: { size?: number }) {
  const inner = Math.round(size * 0.85);
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Minerva"
      style={{ width: size, height: size, borderRadius: size * 0.31, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}
    >
      <Image source={MINERVA_HEAD_IMAGE} style={{ width: inner, height: inner, borderRadius: inner * 0.3 }} />
    </View>
  );
}
