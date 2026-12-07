import { Image, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

const MRV_COIN = require("@/assets/brand/mrv-coin.png");
const MINERVA_HEAD = require("@/assets/brand/minerva-head.png");

export type ChainBadge = "minerva" | "robinhood" | undefined;

interface Props {
  /** "mrv" and "eth" draw their real marks; anything else shows the symbol's first letter. */
  token: "mrv" | "eth" | string;
  chain?: ChainBadge;
  size?: number;
}

function EthMark({ size }: { size: number }) {
  return (
    <Svg width={size * 0.48} height={size * 0.72} viewBox="0 0 20 32">
      <Path d="M10 0L0 16.3 10 22.2 20 16.3z" fill="#ffffff" />
      <Path d="M10 0v22.2L0 16.3z" fill="#dfe4fb" />
      <Path d="M10 24.1L0 18.2 10 32l10-13.8z" fill="#ffffff" />
      <Path d="M10 24.1V32L0 18.2z" fill="#dfe4fb" />
    </Svg>
  );
}

/** Token logo with a small chain badge in the corner, the way the bold design shows networks. */
export function TokenLogo({ token, chain, size = 42 }: Props) {
  const badge = Math.round(size * 0.42);
  const key = token.toLowerCase();
  return (
    <View style={{ width: size, height: size }}>
      {key === "mrv" ? (
        <Image source={MRV_COIN} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : key === "eth" ? (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: "#627eea", alignItems: "center", justifyContent: "center" }}>
          <EthMark size={size} />
        </View>
      ) : (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.raised, alignItems: "center", justifyContent: "center" }}>
          <Text weight="bold" style={{ fontSize: size * 0.36, color: colors.text }}>
            {token.slice(0, 1).toUpperCase()}
          </Text>
        </View>
      )}
      {chain === "minerva" ? (
        <Image
          source={MINERVA_HEAD}
          style={{ position: "absolute", right: -3, bottom: -3, width: badge, height: badge, borderRadius: badge / 3, borderWidth: 2, borderColor: colors.panel }}
        />
      ) : chain === "robinhood" ? (
        // Stand-in until the token registry serves the official Robinhood Chain logo.
        <View
          style={{ position: "absolute", right: -3, bottom: -3, width: badge, height: badge, borderRadius: badge / 3, borderWidth: 2, borderColor: colors.panel, backgroundColor: "#c3f53c", alignItems: "center", justifyContent: "center" }}
        >
          <Text weight="bold" style={{ fontSize: badge * 0.42, color: colors.background }}>
            RH
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export const MINERVA_HEAD_IMAGE = MINERVA_HEAD;
export const MRV_COIN_IMAGE = MRV_COIN;

/** The chain mark alone: the Minerva head, or the Robinhood Chain stand-in until the official logo is served. */
export function ChainMark({ chain, size = 28 }: { chain: "minerva" | "robinhood"; size?: number }) {
  if (chain === "minerva") {
    return <Image source={MINERVA_HEAD} style={{ width: size, height: size, borderRadius: size / 3 }} />;
  }
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: "#c3f53c", alignItems: "center", justifyContent: "center" }}>
      <Text weight="bold" style={{ fontSize: size * 0.38, color: colors.background }}>
        RH
      </Text>
    </View>
  );
}
