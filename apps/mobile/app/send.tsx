import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Fuel, ShieldCheck } from "lucide-react-native";
import type { Hex } from "@minerva/core";
import { colors } from "@minerva/ui-tokens";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Button } from "@/components/Button";
import { WarningCard } from "@/components/WarningCard";
import { AssetPicker, type AssetOption } from "@/components/bold/send/AssetPicker";
import { AmountEntry } from "@/components/bold/send/AmountEntry";
import { RecipientField } from "@/components/bold/send/RecipientField";
import { PeopleList } from "@/components/bold/send/PeopleList";
import { DetailRow } from "@/components/bold/send/parts";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { useTokenBalances } from "@/hooks/useTokenBalances";
import {
  encodeErc20Transfer,
  formatBalanceWei,
  formatNativeAmountInput,
  formatTokenUnits,
  isValidEvmAddress,
  normalizeEvmAddress,
  parseNativeAmountToWei,
  parseTokenAmount,
  type MinervaSimulationResult,
} from "@minerva/evm";
import { listContacts, type Contact } from "@/lib/addressBook";
import { HASH_LADDER_NO_REPLACEMENT_TEXT, hashLadderMaxFeeWei } from "@/lib/hashLadder";
import { formatUsd, useMrvPrice } from "@/lib/prices";
import type { TrackedTokenBalance } from "@/lib/tokens";

type Asset = { kind: "native" } | { kind: "token"; token: TrackedTokenBalance };

function tryParseNative(value: string): bigint | undefined {
  try {
    const wei = parseNativeAmountToWei(value);
    return wei > 0n ? wei : undefined;
  } catch {
    return undefined;
  }
}

function tryParseToken(value: string, decimals: number): bigint | undefined {
  try {
    const units = parseTokenAmount(value, decimals);
    return units > 0n ? units : undefined;
  } catch {
    return undefined;
  }
}

/** Send MRV or any tracked ERC-20. Token sends are executePQ calls carrying transfer() calldata. */
export default function Send() {
  const snapshot = useAccountSnapshot();
  const params = useLocalSearchParams<{ recipient?: string; token?: string }>();
  const balances = useTokenBalances({
    chainId: snapshot.chainId,
    rpcUrl: snapshot.rpcUrl,
    indexerUrl: snapshot.indexerUrl,
    address: snapshot.activeAddress,
    enabled: snapshot.accountReady,
  });
  const price = useMrvPrice(snapshot.account.chainId);
  const [asset, setAsset] = useState<Asset>({ kind: "native" });
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [sim, setSim] = useState<MinervaSimulationResult | undefined>();
  const [simulating, setSimulating] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [maxError, setMaxError] = useState<string | undefined>();

  const trimmedRecipient = recipient.trim();
  const recipientValid = isValidEvmAddress(trimmedRecipient);
  const recipientIsInvalid = trimmedRecipient.length > 0 && !recipientValid;
  const token = asset.kind === "token" ? balances.tokens.find((t) => t.address === asset.token.address) ?? asset.token : undefined;
  const symbol = token ? token.symbol : snapshot.nativeCurrencySymbol;
  const parsedUnits = token ? tryParseToken(amount, token.decimals) : tryParseNative(amount);
  const amountIsInvalid = amount.trim().length > 0 && parsedUnits === undefined;
  const availableUnits = token ? token.balance : snapshot.balanceWei;
  const insufficientFunds = parsedUnits !== undefined && availableUnits !== undefined && parsedUnits > availableUnits;
  const accountReady = snapshot.accountReady && snapshot.status === "live";
  const walletUnlocked = snapshot.walletStatus === "unlocked";
  const watchOnly = snapshot.isWatchOnly;
  const hashLadder = snapshot.keyType === "hash-ladder";

  // Preselect a token when arriving from its detail screen.
  useEffect(() => {
    if (!params.token) return;
    const match = balances.tokens.find((t) => t.address.toLowerCase() === params.token?.toLowerCase());
    if (match) setAsset({ kind: "token", token: match });
  }, [params.token, balances.tokens]);

  const recentRecipients = useMemo(() => {
    const seen = new Set<string>();
    return snapshot.activity
      .filter((item) => item.type === "send" && "to" in item && typeof item.to === "string" && isValidEvmAddress(item.to))
      .map((item) => (item as { to: string }).to)
      .filter((address) => {
        const key = address.toLowerCase();
        if (key === snapshot.activeAddress?.toLowerCase() || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 3);
  }, [snapshot.activeAddress, snapshot.activity]);

  useEffect(() => {
    if (params.recipient && isValidEvmAddress(params.recipient)) setRecipient(params.recipient);
  }, [params.recipient]);

  useEffect(() => {
    let active = true;
    listContacts()
      .then((items) => {
        if (active) setContacts(items.slice(0, 3));
      })
      .catch(() => {
        if (active) setContacts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  // The call the review will sign: a plain value transfer, or transfer() on the token contract.
  const call = useMemo(() => {
    if (!recipientValid || parsedUnits === undefined) return undefined;
    const to = normalizeEvmAddress(trimmedRecipient) as Hex;
    if (token) return { target: token.address, valueWei: 0n, data: encodeErc20Transfer(to, parsedUnits), recipient: to };
    return { target: to, valueWei: parsedUnits, data: "0x" as Hex, recipient: to };
  }, [parsedUnits, recipientValid, token, trimmedRecipient]);

  useEffect(() => {
    if (!call) {
      setSim(undefined);
      return;
    }
    let active = true;
    setSimulating(true);
    const handle = setTimeout(() => {
      snapshot
        .simulateTransfer({ to: call.target, valueWei: call.valueWei, data: call.data })
        .then((result) => {
          if (active) setSim(result);
        })
        .catch(() => {
          if (active) setSim(undefined);
        })
        .finally(() => {
          if (active) setSimulating(false);
        });
    }, 450);
    return () => {
      active = false;
      clearTimeout(handle);
    };
  }, [snapshot, call]);

  const useMaxAmount = async () => {
    setMaxError(undefined);
    if (token) {
      setAmount(formatTokenUnits(token.balance, token.decimals, token.decimals));
      return;
    }
    if (!recipientValid) {
      setMaxError("Enter a valid recipient before using Max so the wallet can estimate a real fee.");
      return;
    }
    if (snapshot.balanceWei === undefined) {
      setMaxError("Balance is unavailable because the RPC read has not completed.");
      return;
    }
    try {
      if (hashLadder) {
        // The fee a hash-based send reserves is set by the wallet core, not by the simulation.
        if (!snapshot.rpcUrl) throw new Error("Max needs a live gas price.");
        const spendableWei = snapshot.balanceWei - (await hashLadderMaxFeeWei({ chainId: snapshot.chainId, rpcUrl: snapshot.rpcUrl }));
        if (spendableWei <= 0n) {
          setMaxError("Balance is not enough to cover the network fee.");
          return;
        }
        setAmount(formatNativeAmountInput(spendableWei));
        return;
      }
      const estimate = await snapshot.simulateTransfer({ to: normalizeEvmAddress(trimmedRecipient), valueWei: 1n });
      if (estimate.maxFeeWei === undefined) {
        setMaxError("Max needs a live gas price and gas estimate.");
        return;
      }
      const spendableWei = snapshot.balanceWei - estimate.maxFeeWei;
      if (spendableWei <= 0n) {
        setMaxError("Balance is not enough to cover the network fee.");
        return;
      }
      setAmount(formatNativeAmountInput(spendableWei));
    } catch (error) {
      setMaxError(error instanceof Error ? error.message : "Could not calculate Max from live RPC.");
    }
  };

  // 10 / 25 / 50 % of the balance. Only fills the field: the fee check and simulation below still apply.
  const fillPercent = (percent: number) => {
    setMaxError(undefined);
    if (availableUnits === undefined) {
      setMaxError("Balance is unavailable because the RPC read has not completed.");
      return;
    }
    const units = (availableUnits * BigInt(percent)) / 100n;
    setAmount(token ? formatTokenUnits(units, token.decimals, token.decimals) : formatNativeAmountInput(units));
  };

  const wouldRevert = sim ? !sim.willSucceed : false;
  const simInsufficient = sim?.insufficientFunds ?? false;
  const canReview = accountReady && walletUnlocked && !watchOnly && call !== undefined && !insufficientFunds && !wouldRevert && !simInsufficient;

  const availableLabel = token
    ? `${formatTokenUnits(token.balance, token.decimals)} ${token.symbol}`
    : snapshot.balanceLabel;

  const assetOptions = useMemo<AssetOption[]>(() => {
    const options: AssetOption[] = [
      { key: "native", symbol: snapshot.nativeCurrencySymbol, logo: "mrv", available: snapshot.balanceLabel },
      ...balances.visible.map((t) => ({ key: t.address, symbol: t.symbol, logo: t.symbol, available: `${formatTokenUnits(t.balance, t.decimals)} ${t.symbol}` })),
    ];
    // A token preselected from its detail screen may be hidden from the list; keep it pickable.
    if (token && !options.some((o) => o.key === token.address)) {
      options.push({ key: token.address, symbol: token.symbol, logo: token.symbol, available: availableLabel });
    }
    return options;
  }, [availableLabel, balances.visible, snapshot.balanceLabel, snapshot.nativeCurrencySymbol, token]);

  const selectAsset = (key: string) => {
    if (key === "native") {
      setAsset({ kind: "native" });
      return;
    }
    const match = balances.visible.find((t) => t.address === key) ?? (token?.address === key ? token : undefined);
    if (match) setAsset({ kind: "token", token: match });
  };

  const usdHint =
    !token && price && parsedUnits !== undefined ? `≈ ${formatUsd((Number(parsedUnits) / 1e18) * price.usd)}` : undefined;

  return (
    <PageContainer>
      <PageHeader title="Send" eyebrow="03 / Transfer" showBack centerTitle trailing={<View className="w-11" />} />

      <View className="gap-4">
        {!accountReady ? (
          <WarningCard severity="info" title="Account is loading" detail="Wait for the live Minerva Account address and balance before preparing a transfer." />
        ) : null}
        {watchOnly ? (
          <WarningCard severity="review" title="Watch-only account" detail="This account has no key on this device. Switch to a key-backed account to send." />
        ) : null}
        {accountReady && !walletUnlocked && !watchOnly ? (
          <WarningCard severity="review" title="Unlock required" detail="Viewing balance works while locked. Unlock before signing a transfer." />
        ) : null}
        {hashLadder && !watchOnly ? (
          <WarningCard severity="info" title="Hash-based account" detail={HASH_LADDER_NO_REPLACEMENT_TEXT} />
        ) : null}

        <View className="gap-1.5">
          <Text variant="caption" weight="bold" muted className="px-1" style={{ fontSize: 12 }}>
            From {snapshot.activeAccount?.label ?? "Minerva Account"}
          </Text>
          <AssetPicker
            options={assetOptions}
            selectedKey={token?.address ?? "native"}
            chainName={snapshot.chainName}
            onSelect={selectAsset}
            onAddToken={() => router.push("/tokens" as Href)}
          />
        </View>

        <AmountEntry
          value={amount}
          onChangeText={setAmount}
          symbol={symbol}
          hint={usdHint}
          problem={amountIsInvalid || insufficientFunds}
          onPercent={fillPercent}
          onMax={useMaxAmount}
          disabled={!accountReady}
        />
        {amountIsInvalid ? (
          <WarningCard severity="warning" title="Invalid amount" detail={token ? `Enter a positive amount with at most ${token.decimals} decimals.` : "Enter a positive decimal amount."} />
        ) : null}
        {insufficientFunds ? <WarningCard severity="warning" title="Insufficient funds" detail={`Available ${availableLabel} can't cover this amount.`} /> : null}
        {maxError ? <WarningCard severity="review" title="Max unavailable" detail={maxError} /> : null}

        <RecipientField
          value={recipient}
          onChangeText={setRecipient}
          onScan={() => router.push("/scan-recipient")}
          invalid={recipientIsInvalid}
        />
        {recipientIsInvalid ? <WarningCard severity="warning" title="Invalid recipient" detail="Address does not look like a valid 0x address." /> : null}

        <PeopleList
          contacts={contacts.map((c) => ({ key: c.id, address: c.address, name: c.label }))}
          recent={recentRecipients.map((address) => ({ key: address, address }))}
          current={recipient}
          onPick={setRecipient}
        />

        {canReview || simulating || sim ? (
          <View className="bg-mv-panel rounded-lg px-3.5 py-0.5">
            <DetailRow
              Icon={ShieldCheck}
              label="Simulation"
              value={simulating ? "Checking…" : wouldRevert ? "Would fail" : sim ? "Passes" : "—"}
              valueColor={!simulating && wouldRevert ? colors.coral : !simulating && sim ? colors.mint : undefined}
            />
            <DetailRow
              Icon={Fuel}
              label="Network fee"
              value={sim?.maxFeeWei !== undefined ? `~${formatBalanceWei(sim.maxFeeWei)} ${snapshot.nativeCurrencySymbol}` : "—"}
            />
            <DetailRow
              label={token ? "Fee paid in" : "Total out"}
              value={token ? snapshot.nativeCurrencySymbol : sim ? `${formatBalanceWei(sim.totalOutWei)} ${snapshot.nativeCurrencySymbol}` : "—"}
              last
            />
          </View>
        ) : null}

        {wouldRevert ? (
          <WarningCard severity="critical" title="Transfer would revert" detail={sim?.revertReason ?? "The node rejected this transfer in simulation."} />
        ) : null}
        {simInsufficient && !insufficientFunds ? (
          <WarningCard severity="warning" title="Value + fee exceeds balance" detail="Lower the amount to leave room for the network fee." />
        ) : null}

        <View className="gap-3 mt-2">
          {accountReady && !walletUnlocked && !watchOnly ? (
            <Button size="block" variant="secondary" onPress={() => router.push("/unlock")}>
              Unlock wallet
            </Button>
          ) : null}
          <Button
            size="block"
            onPress={() => {
              if (!call || parsedUnits === undefined) return;
              router.push({
                pathname: "/transaction-review",
                params: {
                  target: call.target,
                  recipient: call.recipient,
                  amount,
                  valueWei: call.valueWei.toString(),
                  data: call.data,
                  asset: symbol,
                  ...(token
                    ? { tokenAddress: token.address, tokenSymbol: token.symbol, tokenDecimals: String(token.decimals), tokenUnits: parsedUnits.toString() }
                    : {}),
                },
              });
            }}
            disabled={!canReview}
          >
            Review
          </Button>
        </View>
      </View>
    </PageContainer>
  );
}
