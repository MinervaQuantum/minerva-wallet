import { useState } from "react";
import { Pressable, View } from "react-native";
import { router, type Href } from "expo-router";
import { Eye, EyeOff, Plus, Trash2, type LucideIcon } from "lucide-react-native";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { Badge } from "@/components/Badge";
import { WarningCard } from "@/components/WarningCard";
import { TokenLogo } from "@/components/bold/TokenLogo";
import { IconTile } from "@/components/bold/IconTile";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import { addCustomToken, removeTrackedToken, setTokenHidden } from "@/lib/tokens";
import { formatTokenUnits } from "@minerva/evm";
import { colors } from "@minerva/ui-tokens";

function RowAction({ Icon, label, onPress, tint }: { Icon: LucideIcon; label: string; onPress: () => void; tint?: string }) {
  const color = tint ?? colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-1 flex-row items-center justify-center gap-1.5 h-11 rounded-md bg-mv-raised active:opacity-70"
    >
      <Icon size={16} color={color} strokeWidth={2.4} />
      <Text variant="caption" weight="bold" style={{ color }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Token list management: add by contract address, hide, remove. Discovery comes from the indexer. */
export default function Tokens() {
  const snapshot = useAccountSnapshot();
  const balances = useTokenBalances({
    chainId: snapshot.chainId,
    rpcUrl: snapshot.rpcUrl,
    indexerUrl: snapshot.indexerUrl,
    address: snapshot.activeAddress,
    enabled: snapshot.accountReady,
  });
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | undefined>();
  const [error, setError] = useState<string | undefined>();

  const add = async () => {
    setBusy(true);
    setError(undefined);
    setNote(undefined);
    try {
      const token = await addCustomToken(snapshot.chainId, address, { chainId: snapshot.chainId, rpcUrl: snapshot.rpcUrl });
      setNote(`Added ${token.symbol} (${token.name})`);
      setAddress("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add token");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContainer>
      <PageHeader title="Tokens" showBack centerTitle />
      <View className="gap-4">
        <View className="bg-mv-panel rounded-lg p-4 gap-3">
          <View className="flex-row items-center gap-3">
            <IconTile Icon={Plus} tone="accent" />
            <View className="flex-1">
              <Text variant="body-lg" weight="bold">
                Add a token
              </Text>
              <Text variant="caption" muted>
                Paste its contract address on {snapshot.chainName}.
              </Text>
            </View>
          </View>
          <Input placeholder="0x…" value={address} onChangeText={setAddress} autoCapitalize="none" autoCorrect={false} accessibilityLabel="Contract address" style={{ backgroundColor: colors.raised }} />
          <Button size="block" onPress={add} disabled={busy || address.trim().length === 0}>
            {busy ? "Reading contract…" : `Add on ${snapshot.chainName}`}
          </Button>
          <Text variant="caption" muted>
            The wallet reads the name, symbol and decimals from the contract. Tokens that moved to or from your account are added
            automatically.
          </Text>
        </View>

        {note ? <WarningCard severity="info" title={note} /> : null}
        {error ? <WarningCard severity="warning" title="Could not add token" detail={error} /> : null}

        <Text variant="title" weight="bold" className="mt-2 px-1">
          Tracked on {snapshot.chainName}
        </Text>
        <View className="gap-2">
          {balances.tokens.length === 0 ? (
            <View className="bg-mv-panel rounded-lg p-4">
              <Text variant="body" muted>
                {balances.status === "loading" ? "Looking for tokens…" : "No tokens tracked yet."}
              </Text>
            </View>
          ) : (
            balances.tokens.map((token) => (
              <View key={token.address} className="bg-mv-panel rounded-lg px-3.5 pt-3 pb-3.5 gap-3">
                <Pressable
                  onPress={() => router.push({ pathname: "/token-detail", params: { address: token.address } } as Href)}
                  className="flex-row items-center gap-3 active:opacity-70"
                >
                  <View style={{ opacity: token.hidden ? 0.5 : 1 }}>
                    <TokenLogo token={token.symbol} chain="minerva" />
                  </View>
                  <View className="flex-1">
                    <Text variant="body-lg" weight="bold" numberOfLines={1}>
                      {token.name || token.symbol}
                    </Text>
                    <Text variant="caption" muted numberOfLines={1}>
                      {token.symbol} · {token.address.slice(0, 6)}…{token.address.slice(-4)}
                    </Text>
                  </View>
                  <Text variant="body-lg" weight="bold">
                    {token.error ? "—" : formatTokenUnits(token.balance, token.decimals)}
                  </Text>
                </Pressable>
                {token.hidden || token.source === "discovered" ? (
                  <View className="flex-row gap-1.5">
                    {token.hidden ? <Badge label="Hidden" /> : null}
                    {token.source === "discovered" ? <Badge label="Discovered" /> : null}
                  </View>
                ) : null}
                <View className="flex-row gap-2">
                  <RowAction
                    Icon={token.hidden ? Eye : EyeOff}
                    label={token.hidden ? "Show" : "Hide"}
                    onPress={() => setTokenHidden(snapshot.chainId, token.address, !token.hidden)}
                  />
                  <RowAction Icon={Trash2} label="Remove" tint={colors.coral} onPress={() => removeTrackedToken(snapshot.chainId, token.address)} />
                </View>
              </View>
            ))
          )}
        </View>
      </View>
    </PageContainer>
  );
}
