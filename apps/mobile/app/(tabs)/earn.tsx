import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, RefreshControl, Share, View } from "react-native";
import { router, useFocusEffect, type Href } from "expo-router";
import { ChartColumn, Check, Copy, ExternalLink, Gift, HandCoins, Link2, Pencil, RotateCw, Share2, Trash2, Wallet, X, type LucideIcon } from "lucide-react-native";
import {
  BRIDGE_LIQUIDITY_URL,
  BRIDGE_REFER_URL,
  BRIDGE_STATS_URL,
  BRIDGE_WITHDRAWAL_DELAY_DAYS,
  checkRobinhoodAddress,
  formatRewardsMrv,
  summarizeBridgePool,
  summarizeLpPosition,
} from "@minerva/evm";
import { colors } from "@minerva/ui-tokens";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { WarningCard } from "@/components/WarningCard";
import { IconTile } from "@/components/bold/IconTile";
import { ActionButton } from "@/components/bold/settings/ActionButton";
import { copyText } from "@/lib/clipboard";
import { openExternalUrl } from "@/lib/externalActions";
import { getEarnAddress, ownMinervaAddresses, setEarnAddress, useActiveChainId, useEarnData } from "@/lib/earn";

function shortAddress(address: string): string {
  return `${address.slice(0, 8)}…${address.slice(-6)}`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="bg-mv-raised rounded-lg p-3 gap-1" style={{ flexBasis: "47%", flexGrow: 1 }}>
      <Text variant="caption" weight="semibold" muted>
        {label}
      </Text>
      <Text variant="body-lg" weight="bold" numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-2.5">
      <Text variant="body" muted>
        {label}
      </Text>
      <Text variant="body" weight="bold" numberOfLines={1} className="text-right" style={{ maxWidth: "60%" }}>
        {value}
      </Text>
    </View>
  );
}

function Section({ title, Icon, children }: { title: string; Icon: LucideIcon; children: ReactNode }) {
  return (
    <View className="bg-mv-panel rounded-xxl p-5 gap-3">
      <View className="flex-row items-center gap-3">
        <IconTile Icon={Icon} tone="accent" size={36} />
        <Text variant="title" weight="bold" className="flex-1">
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

function SmallAction({ Icon, label, onPress, strong }: { Icon: LucideIcon; label: string; onPress: () => void; strong?: boolean }) {
  const fg = strong ? colors.accentInk : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`flex-1 h-12 rounded-lg flex-row items-center justify-center gap-2 ${strong ? "bg-mv-accent active:bg-[#d9a93a]" : "bg-mv-raised active:opacity-80"}`}
    >
      <Icon size={17} color={fg} strokeWidth={2.4} />
      <Text variant="body" weight="bold" style={{ color: fg }}>
        {label}
      </Text>
    </Pressable>
  );
}

function ErrorLine({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <View className="flex-row items-center gap-2 rounded-lg p-3" style={{ backgroundColor: "rgba(242,166,90,0.12)" }}>
      <Text variant="caption" className="flex-1 text-mv-bone">
        {text}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Retry" onPress={onRetry} className="flex-row items-center gap-1.5 h-9 px-3 rounded-md bg-mv-raised active:opacity-80">
        <RotateCw size={14} color={colors.accent} strokeWidth={2.4} />
        <Text variant="caption" weight="bold" style={{ color: colors.accent }}>
          Retry
        </Text>
      </Pressable>
    </View>
  );
}

function AddressEditor({
  draft,
  error,
  canCancel,
  onChange,
  onSave,
  onCancel,
}: {
  draft: string;
  error?: string;
  canCancel: boolean;
  onChange: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <View className="gap-3">
      <Text variant="body" muted>
        Add the Robinhood Chain address you deposit from, for example your MetaMask address. The wallet only reads it.
      </Text>
      <Input
        label="Robinhood Chain address"
        placeholder="0x…"
        value={draft}
        onChangeText={onChange}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        autoFocus
        onSubmitEditing={onSave}
        style={{ backgroundColor: colors.raised }}
      />
      {error ? <WarningCard severity="warning" title="Cannot use this address" detail={error} /> : null}
      <View className="flex-row gap-2">
        {canCancel ? <SmallAction Icon={X} label="Cancel" onPress={onCancel} /> : null}
        <SmallAction strong Icon={Check} label="Save" onPress={onSave} />
      </View>
    </View>
  );
}

/**
 * Earn: the bridge liquidity pool on Robinhood Chain and the referral program, read-only.
 * The wallet cannot sign on Robinhood Chain, so deposits, withdrawals and referral setup open the
 * bridge web pages in the system browser, where a Robinhood Chain wallet such as MetaMask signs.
 */
export default function Earn() {
  const chainId = useActiveChainId();
  const [address, setAddress] = useState<string | undefined>();
  const [addressLoaded, setAddressLoaded] = useState(false);
  /** Which section shows the address editor, if any. */
  const [editing, setEditing] = useState<"position" | "referral" | null>(null);
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | undefined>();
  const [copied, setCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const earn = useEarnData(chainId, address);

  useEffect(() => {
    getEarnAddress()
      .then(setAddress)
      .catch(() => undefined)
      .finally(() => setAddressLoaded(true));
  }, []);

  // Coming back to the tab (say, after depositing in the browser) re-reads the numbers.
  const firstFocus = useRef(true);
  const { refresh } = earn;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      void refresh();
    }, [refresh]),
  );

  const onPullRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const startEditing = (where: "position" | "referral") => {
    setDraft(address ?? "");
    setDraftError(undefined);
    setEditing(where);
  };

  const saveAddress = async () => {
    const check = checkRobinhoodAddress(draft, await ownMinervaAddresses().catch(() => []));
    if (!check.ok) {
      setDraftError(check.message);
      return;
    }
    await setEarnAddress(check.address);
    setAddress(check.address);
    setEditing(null);
    setDraftError(undefined);
  };

  const removeAddress = async () => {
    await setEarnAddress(undefined);
    setAddress(undefined);
    setEditing(null);
  };

  const referralLink = earn.referral.data?.link;
  const copyLink = async () => {
    if (!referralLink || !(await copyText(referralLink, "Link"))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const shareLink = async () => {
    if (!referralLink) return;
    try {
      await Share.share({ message: referralLink });
    } catch {
      // No share sheet here (some desktop webviews): copy instead.
      await copyLink();
    }
  };

  if (chainId === undefined) {
    return (
      <PageContainer>
        <PageHeader title="Earn" />
      </PageContainer>
    );
  }

  if (!earn.enabled) {
    return (
      <PageContainer>
        <PageHeader title="Earn bridge fees" />
        <View className="gap-4">
          <WarningCard severity="info" title="Earning is on mainnet only" detail="Switch to Minerva mainnet to see the pool and your position." />
          <Button variant="secondary" size="block" onPress={() => router.push("/networks" as Href)}>
            Change network
          </Button>
        </View>
      </PageContainer>
    );
  }

  const pool = earn.stats.data ? summarizeBridgePool(earn.stats.data) : undefined;
  const lp = earn.position.data ? summarizeLpPosition(earn.position.data) : undefined;
  const ref = earn.referral.data;
  const loadingValue = earn.stats.loading ? "…" : "—";
  const editor = (
    <AddressEditor
      draft={draft}
      error={draftError}
      canCancel
      onChange={(text) => {
        setDraft(text);
        setDraftError(undefined);
      }}
      onSave={() => void saveAddress()}
      onCancel={() => setEditing(null)}
    />
  );

  return (
    <PageContainer refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onPullRefresh()} tintColor={colors.accent} />}>
      <PageHeader title="Earn bridge fees" />

      <View className="gap-4">
        <Text variant="body" muted className="-mt-2 px-0.5">
          Provide MRV liquidity to the bridge on Robinhood Chain and receive half of the bridge fees, paid weekly.
        </Text>

        {/* Live pool */}
        <Section title="The pool" Icon={HandCoins}>
          <View className="flex-row flex-wrap gap-2">
            <Stat label="LP money in the vault" value={pool ? `${pool.lpInVault} MRV` : loadingValue} />
            <Stat label="Value of one share" value={pool ? `${pool.shareValue} MRV` : loadingValue} />
            <Stat label="Paid to LPs so far" value={pool ? `${pool.paidToLps} MRV` : loadingValue} />
            <Stat label="Next payout" value={pool ? pool.nextPayout : loadingValue} />
          </View>
          {pool ? (
            <Text variant="caption" muted>
              LPs get {pool.lpFeeShare} of every bridge fee. It is added to the pool each week, which raises the value of a share.
            </Text>
          ) : null}
          {earn.stats.error ? <ErrorLine text={earn.stats.error} onRetry={() => void refresh()} /> : null}
        </Section>

        {/* Your position */}
        <Section title="Your position" Icon={Wallet}>
          {editing === "position" ? (
            editor
          ) : !addressLoaded ? null : !address ? (
            <View className="gap-3">
              <Text variant="body" muted>
                Save the Robinhood Chain address you deposit from to see your shares and their value here.
              </Text>
              <View className="flex-row">
                <SmallAction Icon={Link2} label="Add an address" onPress={() => startEditing("position")} />
              </View>
            </View>
          ) : (
            <View className="gap-1">
              <View className="flex-row items-center gap-2">
                <Text variant="mono" className="flex-1" numberOfLines={1}>
                  {shortAddress(address)}
                </Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Change address" onPress={() => startEditing("position")} className="w-10 h-10 rounded-md bg-mv-raised items-center justify-center active:opacity-80">
                  <Pencil size={16} color={colors.text} strokeWidth={2.4} />
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Remove address" onPress={() => void removeAddress()} className="w-10 h-10 rounded-md bg-mv-raised items-center justify-center active:opacity-80">
                  <Trash2 size={16} color={colors.textMuted} strokeWidth={2.4} />
                </Pressable>
              </View>
              <InfoLine label="Shares" value={lp ? lp.shares : earn.position.loading ? "…" : "—"} />
              <InfoLine label="Current value" value={lp ? `${lp.value} MRV` : earn.position.loading ? "…" : "—"} />
              <InfoLine label="Share of pool" value={lp ? lp.shareOfPool : earn.position.loading ? "…" : "—"} />
              {lp && !lp.hasDeposit ? (
                <Text variant="caption" muted>
                  No deposit from this address yet.
                </Text>
              ) : null}
              {earn.position.error ? <ErrorLine text={earn.position.error} onRetry={() => void refresh()} /> : null}
            </View>
          )}
        </Section>

        {/* Refer and earn */}
        <Section title="Refer and earn" Icon={Gift}>
          {editing === "referral" ? (
            editor
          ) : address ? (
            <View className="gap-3">
              <View className="bg-mv-raised rounded-lg px-3.5 py-3">
                <Text variant="mono" selectable style={{ fontSize: 13 }}>
                  {referralLink ?? (earn.referral.loading ? "Loading your link…" : "—")}
                </Text>
              </View>
              <View className="flex-row gap-2">
                <SmallAction strong Icon={copied ? Check : Copy} label={copied ? "Copied" : "Copy"} onPress={() => void copyLink()} />
                <SmallAction Icon={Share2} label="Share" onPress={() => void shareLink()} />
              </View>
              <View>
                <InfoLine label="Referred transfers" value={ref ? String(ref.referredTransfers) : earn.referral.loading ? "…" : "—"} />
                <InfoLine label="Paid to you" value={ref ? `${formatRewardsMrv(ref.paidWei)} MRV` : earn.referral.loading ? "…" : "—"} />
                <InfoLine label="Owed to you" value={ref ? `${formatRewardsMrv(ref.owedWei)} MRV` : earn.referral.loading ? "…" : "—"} />
              </View>
              {earn.referral.error ? <ErrorLine text={earn.referral.error} onRetry={() => void refresh()} /> : null}
              <Text variant="caption" muted>
                You get {pool?.referralFeeShare ?? "10%"} of the bridge fee on transfers made through your link. It is paid weekly in MRV on Robinhood Chain
                {pool?.referralMinPayout ? `, once you are owed at least ${pool.referralMinPayout} MRV` : ""}.
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              <Text variant="body" muted>
                Your link pays to a Robinhood Chain address. Add one to get your link.
              </Text>
              <View className="flex-row">
                <SmallAction Icon={Link2} label="Add an address" onPress={() => startEditing("referral")} />
              </View>
            </View>
          )}
          <Pressable accessibilityRole="link" onPress={() => void openExternalUrl(BRIDGE_REFER_URL)} className="flex-row items-center gap-1.5 self-start py-1 active:opacity-70">
            <Text variant="caption" weight="bold" style={{ color: colors.accent }}>
              How referrals work
            </Text>
            <ExternalLink size={13} color={colors.accent} strokeWidth={2.4} />
          </Pressable>
        </Section>

        <ActionButton label="Deposit or withdraw" Icon={ExternalLink} onPress={() => void openExternalUrl(BRIDGE_LIQUIDITY_URL)} />
        <Text variant="caption" muted className="px-1 -mt-2">
          Opens the bridge in your browser. Connect a Robinhood Chain wallet such as MetaMask there.
        </Text>
        <Pressable accessibilityRole="link" onPress={() => void openExternalUrl(BRIDGE_STATS_URL)} className="flex-row items-center justify-center gap-1.5 py-2 active:opacity-70">
          <ChartColumn size={15} color={colors.accent} strokeWidth={2.4} />
          <Text variant="body" weight="bold" style={{ color: colors.accent }}>
            Bridge stats
          </Text>
        </Pressable>

        <View className="bg-mv-panel rounded-lg p-4">
          <Text variant="caption" muted>
            Earnings depend on how much people bridge. There is no fixed rate. Withdrawals unlock {BRIDGE_WITHDRAWAL_DELAY_DAYS} days after you request them.
          </Text>
        </View>
      </View>
    </PageContainer>
  );
}
