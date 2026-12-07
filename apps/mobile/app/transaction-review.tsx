import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { AppWindow, Fuel, Globe, KeyRound, ListChecks, ShieldCheck, UserRound, Wrench } from "lucide-react-native";
import type { Hex } from "@minerva/core";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { WarningCard } from "@/components/WarningCard";
import { DetailRow, SectionLabel, shortAddress } from "@/components/bold/send/parts";
import { AcknowledgeBox, ChangeList, ChecksPassed, FeeChoices, Fold, ReviewHero, type ChangeItem } from "@/components/bold/send/ReviewParts";
import { colors } from "@minerva/ui-tokens";
import {
  buildTransactionReview,
  createEvmPublicClient,
  formatBalanceWei,
  formatTokenUnits,
  isValidEvmAddress,
  parseNativeAmountToWei,
  simulateWithWalletApi,
  type WalletApiSimulation,
  type MinervaFeeCaps,
  type MinervaFeeLevel,
  type MinervaFeeOption,
  type MinervaSimulationResult,
} from "@minerva/evm";
import { useAccountSnapshot } from "@/hooks/useAccountSnapshot";
import { listContacts, type Contact } from "@/lib/addressBook";
import { getDappRequest, isDappRequestOpen, rejectDappRequest, resolveDappRequest } from "@/lib/dapp/requestBridge";
import { HASH_LADDER_NO_REPLACEMENT_TEXT, HashLadderPendingError, hashLadderMaxFeeWei } from "@/lib/hashLadder";
import { formatUsd, useMrvPrice } from "@/lib/prices";

type FeeChoice = MinervaFeeLevel | "custom";

function isHexData(value: string | undefined): value is Hex {
  return typeof value === "string" && /^0x([0-9a-fA-F]{2})*$/.test(value);
}

/**
 * Review before signing. Everything shown is derived from the live chain (eth_estimateGas,
 * eth_call, eth_gasPrice, eth_getCode) and from the decoded calldata; nothing is mocked. The
 * same screen serves wallet-initiated sends, token transfers and dapp requests (requestId).
 */
export default function TransactionReview() {
  const [advanced, setAdvanced] = useState(false);
  const snapshot = useAccountSnapshot();
  const params = useLocalSearchParams<{
    target?: string;
    recipient?: string;
    amount?: string;
    valueWei?: string;
    asset?: string;
    data?: string;
    tokenAddress?: string;
    tokenSymbol?: string;
    tokenDecimals?: string;
    tokenUnits?: string;
    requestId?: string;
    origin?: string;
    appName?: string;
  }>();

  const dapp = getDappRequest(params.requestId);
  const target = params.target && isValidEvmAddress(params.target) ? (params.target as Hex) : undefined;
  const data: Hex = isHexData(params.data) ? params.data : "0x";
  const contractCall = data !== "0x";
  const token =
    params.tokenSymbol && params.tokenDecimals !== undefined
      ? { symbol: params.tokenSymbol, decimals: Number(params.tokenDecimals), address: params.tokenAddress }
      : undefined;
  let parsedValueWei: bigint | undefined;
  try {
    parsedValueWei = params.valueWei !== undefined ? BigInt(params.valueWei) : undefined;
  } catch {
    parsedValueWei = undefined;
  }
  const nativeSymbol = snapshot.nativeCurrencySymbol;
  const amountLabel = token
    ? `${params.amount ?? (params.tokenUnits ? formatTokenUnits(BigInt(params.tokenUnits), token.decimals) : "—")} ${token.symbol}`
    : params.amount && parsedValueWei !== undefined
      ? `${params.amount} ${params.asset ?? nativeSymbol}`
      : parsedValueWei !== undefined
        ? `${formatBalanceWei(parsedValueWei)} ${nativeSymbol}`
        : `— ${nativeSymbol}`;

  const [sim, setSim] = useState<MinervaSimulationResult | undefined>();
  const [targetHasCode, setTargetHasCode] = useState<boolean | undefined>();
  const [simError, setSimError] = useState<string | undefined>();
  const [simulating, setSimulating] = useState(true);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [feeOptions, setFeeOptions] = useState<MinervaFeeOption[]>([]);
  const [feeChoice, setFeeChoice] = useState<FeeChoice>("normal");
  const [customGwei, setCustomGwei] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();
  const hashLadder = snapshot.keyType === "hash-ladder";
  const [hashLadderFeeWei, setHashLadderFeeWei] = useState<bigint | undefined>();
  const [earlierPending, setEarlierPending] = useState(false);
  // Second opinion from the Minerva wallet API (mainnet only). Advisory: shown as extra cards,
  // never part of what blocks or allows confirmation.
  const [apiSim, setApiSim] = useState<WalletApiSimulation | undefined>();

  const missingRequired = !target || parsedValueWei === undefined || (parsedValueWei <= 0n && !contractCall);

  // A dapp request that is abandoned (back gesture, app switch) must be rejected, not left hanging.
  useEffect(() => {
    const id = params.requestId;
    return () => {
      if (id && isDappRequestOpen(id)) rejectDappRequest(id);
    };
  }, [params.requestId]);

  useEffect(() => {
    listContacts()
      .then(setContacts)
      .catch(() => setContacts([]));
  }, []);

  useEffect(() => {
    if (missingRequired || !target || parsedValueWei === undefined) {
      setSim(undefined);
      setSimError("Missing or invalid transaction details.");
      setSimulating(false);
      return;
    }
    let active = true;
    setSimulating(true);
    snapshot
      .simulateTransfer({ to: target, valueWei: parsedValueWei, data })
      .then((result) => {
        if (active) setSim(result);
      })
      .catch((error: unknown) => {
        if (active) setSimError(error instanceof Error ? error.message : "Simulation unavailable");
      })
      .finally(() => {
        if (active) setSimulating(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.simulateTransfer, target, parsedValueWei, data, missingRequired]);

  useEffect(() => {
    setApiSim(undefined);
    const from = snapshot.activeAddress;
    if (missingRequired || !target || !from || parsedValueWei === undefined) return;
    let active = true;
    void simulateWithWalletApi(snapshot.account.chainId, { from, to: target, valueWei: parsedValueWei, data }).then((result) => {
      if (active) setApiSim(result);
    });
    return () => {
      active = false;
    };
  }, [snapshot.account.chainId, snapshot.activeAddress, target, parsedValueWei, data, missingRequired]);

  useEffect(() => {
    if (!target) return;
    let active = true;
    createEvmPublicClient({ chainId: snapshot.chainId, rpcUrl: snapshot.rpcUrl })
      .getCode({ address: target })
      .then((code) => {
        if (active) setTargetHasCode(Boolean(code && code !== "0x"));
      })
      .catch(() => {
        if (active) setTargetHasCode(undefined);
      });
    return () => {
      active = false;
    };
  }, [snapshot.chainId, snapshot.rpcUrl, target]);

  useEffect(() => {
    let active = true;
    snapshot
      .estimateFees()
      .then((options) => {
        if (active) setFeeOptions(options);
      })
      .catch(() => {
        if (active) setFeeOptions([]);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot.estimateFees]);

  // A hash-based account pays one fee the wallet core sets with headroom; there is no fee choice
  // because a pending transaction can never be re-signed with another fee.
  useEffect(() => {
    if (!hashLadder || !snapshot.rpcUrl) return;
    let active = true;
    hashLadderMaxFeeWei({ chainId: snapshot.chainId, rpcUrl: snapshot.rpcUrl })
      .then((fee) => {
        if (active) setHashLadderFeeWei(fee);
      })
      .catch(() => {
        if (active) setHashLadderFeeWei(undefined);
      });
    return () => {
      active = false;
    };
  }, [hashLadder, snapshot.chainId, snapshot.rpcUrl]);

  const selectedFee: MinervaFeeCaps | undefined = useMemo(() => {
    if (feeChoice === "custom") {
      try {
        const cap = parseNativeAmountToWei(customGwei, 9);
        return cap > 0n ? { gasTipCap: cap, gasFeeCap: cap } : undefined;
      } catch {
        return undefined;
      }
    }
    const option = feeOptions.find((o) => o.level === feeChoice);
    return option ? { gasTipCap: option.gasTipCap, gasFeeCap: option.gasFeeCap } : undefined;
  }, [customGwei, feeChoice, feeOptions]);

  const recentRecipients = useMemo(
    () =>
      snapshot.activity
        .filter((item) => item.type === "send" && "to" in item && typeof item.to === "string" && isValidEvmAddress(item.to))
        .map((item) => (item as { to: string }).to as Hex)
        .slice(0, 10),
    [snapshot.activity],
  );

  const review = buildTransactionReview({
    target,
    valueWei: parsedValueWei ?? 0n,
    data,
    nativeSymbol,
    simulation: sim,
    simulationError: simulating ? undefined : simError,
    targetHasCode,
    knownAddresses: [snapshot.activeAddress, token?.address].filter((a): a is Hex => Boolean(a)),
    senderAddress: snapshot.activeAddress,
    contacts: contacts.map((c) => ({ label: c.label, address: c.address as Hex })),
    recentRecipients,
    token: token ? { symbol: token.symbol, decimals: token.decimals } : undefined,
    requestingApp: dapp ? { name: params.appName ?? dapp.meta.name ?? dapp.meta.origin, origin: dapp.meta.origin, verified: false } : undefined,
  });

  const willRevert = sim ? !sim.willSucceed : false;
  const insufficient = sim?.insufficientFunds ?? false;
  const walletUnlocked = snapshot.walletStatus === "unlocked";
  const watchOnly = snapshot.isWatchOnly;
  const criticalRisks = review.warnings.filter((w) => w.severity === "critical" && w.id !== "simulation-reverts");
  const needsAcknowledgement = criticalRisks.length > 0 && !acknowledged;
  const blockConfirm =
    missingRequired ||
    simulating ||
    willRevert ||
    insufficient ||
    !walletUnlocked ||
    watchOnly ||
    needsAcknowledgement ||
    (!hashLadder && feeChoice === "custom" && !selectedFee) ||
    snapshot.pqTxStatus === "requesting";

  const recipientForDisplay = (params.recipient && isValidEvmAddress(params.recipient) ? params.recipient : target) as string | undefined;
  const contractLabel = targetHasCode === undefined ? "Checking" : targetHasCode ? (token ? "Token contract" : review.unknownContract ? "Unknown contract" : "Known contract") : "Wallet address";
  const feeValue = hashLadder
    ? hashLadderFeeWei !== undefined
      ? `≤ ${formatBalanceWei(hashLadderFeeWei)} ${nativeSymbol}`
      : `${nativeSymbol} gas`
    : selectedFee && sim?.gasEstimate !== undefined
      ? `≤ ${formatBalanceWei(selectedFee.gasFeeCap * sim.gasEstimate)} ${nativeSymbol}`
      : sim?.maxFeeWei !== undefined
        ? `~${formatBalanceWei(sim.maxFeeWei)} ${nativeSymbol}`
        : `${nativeSymbol} gas`;

  const reject = () => {
    if (params.requestId) rejectDappRequest(params.requestId);
    router.back();
  };

  const confirm = async () => {
    if (!target || parsedValueWei === undefined) return;
    setSubmitError(undefined);
    setEarlierPending(false);
    try {
      const receipt = await snapshot.sendPQTransfer({
        target,
        valueWei: parsedValueWei.toString(),
        data,
        fee: hashLadder ? undefined : selectedFee,
        title: token ? `Sent ${amountLabel}` : dapp ? `${params.appName ?? dapp.meta.origin}: ${review.action}` : contractCall ? review.action : `Sent ${amountLabel}`,
        detail: recipientForDisplay ? `To ${recipientForDisplay.slice(0, 6)}...${recipientForDisplay.slice(-4)}` : undefined,
        asset: token?.symbol ?? params.asset ?? nativeSymbol,
        amountLabel,
      });
      if (params.requestId) {
        resolveDappRequest(params.requestId, receipt.transactionHash);
        router.back();
        return;
      }
      router.replace("/(tabs)/activity");
    } catch (error) {
      // HashLadderPendingError: nothing new was signed; its message says why and what to do.
      setEarlierPending(error instanceof HashLadderPendingError);
      setSubmitError(error instanceof Error ? error.message : "Transaction failed.");
    }
  };

  // ---- display only: everything below reads the values computed above ----
  const price = useMrvPrice(snapshot.account.chainId);
  const appName = dapp ? params.appName ?? dapp.meta.name ?? dapp.meta.origin : undefined;
  const nativeLogo = "mrv";
  const amountHeadline = Boolean(token) || !contractCall || (parsedValueWei ?? 0n) > 0n;
  const headline = amountHeadline ? amountLabel : review.action;
  const heroLines: string[] = [];
  if (amountHeadline && contractCall && !token) heroLines.push(review.action);
  else if (recipientForDisplay) heroLines.push(`To ${shortAddress(recipientForDisplay)}`);
  if (!token && price && parsedValueWei !== undefined && parsedValueWei > 0n) heroLines.push(`≈ ${formatUsd((Number(parsedValueWei) / 1e18) * price.usd)}`);
  if (!amountHeadline && review.call) heroLines.push(review.call.summary);

  // Coins leaving the account (coral) and, for a plain or token transfer, what the other side gets (mint).
  const changeItems: ChangeItem[] = [];
  review.balanceChanges
    .filter((change) => change.kind !== "fee")
    .forEach((change, i) => {
      const logo = change.kind === "value" ? nativeLogo : change.asset;
      changeItems.push({ key: `out-${i}`, direction: "out", caption: "You send", amount: change.label, logo });
      changeItems.push({
        key: `in-${i}`,
        direction: "in",
        caption: change.kind === "value" && contractCall ? "Contract gets" : "They get",
        amount: change.label.replace(/^−/, "+"),
        logo,
      });
    });

  const signatureLabel = hashLadder ? "MHL-1 hash-based signature" : "ML-DSA PQ signature";
  const nonceLabel = snapshot.pqAccount?.nativeTransactionNonce ?? snapshot.pqAccount?.nonce;
  const simulationColor = simulating ? undefined : review.simulation.state === "ok" ? colors.mint : review.simulation.state === "reverts" ? colors.coral : undefined;
  const allClear =
    !simulating && review.simulation.state === "ok" && review.warnings.length === 0 && !insufficient && !missingRequired;
  const feeLevels = (["slow", "normal", "fast"] as const).map((level) => {
    const option = feeOptions.find((o) => o.level === level);
    return {
      key: level as FeeChoice,
      label: level.charAt(0).toUpperCase() + level.slice(1),
      sub: option ? `${formatBalanceWei(option.gasFeeCap * (sim?.gasEstimate ?? 1n), 6)}` : "…",
    };
  });

  return (
    <PageContainer>
      <PageHeader title="Review" showBack centerTitle trailing={<View className="w-11" />} />

      <View className="gap-4">
        {dapp ? (
          <View className="flex-row items-center gap-3 bg-mv-panel rounded-lg p-3.5">
            <View className="w-10 h-10 rounded-md items-center justify-center" style={{ backgroundColor: "rgba(124,108,255,0.18)" }}>
              <AppWindow size={20} color={colors.violetSoft} strokeWidth={2.2} />
            </View>
            <Text variant="body" className="flex-1">
              <Text variant="body" weight="bold">
                {appName}
              </Text>{" "}
              asks {snapshot.activeAccount?.label ?? "your account"} to sign this on {snapshot.chainName}.
            </Text>
          </View>
        ) : null}

        <ReviewHero
          logo={token ? token.symbol : nativeLogo}
          headline={headline}
          large={amountHeadline}
          lines={heroLines}
          badge={<Badge label={dapp ? "App request" : snapshot.account.security.mode} />}
        />

        <View className="gap-2">
          <SectionLabel>What will change</SectionLabel>
          {changeItems.length > 0 ? (
            <ChangeList
              items={changeItems}
              footer={
                <DetailRow Icon={Fuel} label="Network fee, at most" value={feeValue} last />
              }
            />
          ) : (
            <View className="bg-mv-panel rounded-lg px-3.5 py-1">
              <View className="py-3" style={{ borderBottomWidth: 1, borderBottomColor: colors.line }}>
                <Text variant="body" muted>
                  {review.approval ? "No coins move now. This gives a contract permission to spend a token." : "No coins leave your account except the fee."}
                </Text>
              </View>
              {review.approval ? (
                <DetailRow label="Approval" value={review.approval.unlimited ? "Unlimited" : review.approval.amountWei.toString()} valueColor={review.approval.unlimited ? colors.warn : undefined} />
              ) : null}
              <DetailRow Icon={Fuel} label="Network fee, at most" value={feeValue} last />
            </View>
          )}
        </View>

        <View className="bg-mv-panel rounded-lg px-3.5 py-0.5">
          <DetailRow
            Icon={UserRound}
            label="To"
            detail={contractLabel}
            value={recipientForDisplay ? shortAddress(recipientForDisplay) : "Missing"}
            valueColor={recipientForDisplay ? undefined : colors.coral}
          />
          {token && target ? <DetailRow label="Token contract" value={shortAddress(target)} /> : null}
          <DetailRow Icon={KeyRound} label="From" value={snapshot.activeAccount?.label ?? "Minerva Account"} />
          <DetailRow Icon={Globe} label="Network" value={snapshot.chainName} />
          {dapp ? <DetailRow label="Requesting app" value={review.requestingApp} /> : null}
          {review.call ? <DetailRow label="Contract call" value={`${review.call.name}: ${review.call.summary}`} /> : null}
          {review.approval && changeItems.length > 0 ? (
            <DetailRow label="Approvals" value={review.approval.unlimited ? "Unlimited" : review.approval.amountWei.toString()} />
          ) : null}
          <DetailRow Icon={ShieldCheck} label="Simulation" value={simulating ? "Simulating…" : review.simulation.label} valueColor={simulationColor} last />
        </View>

        <View className="gap-2">
          <SectionLabel Icon={ListChecks}>Checks</SectionLabel>
          {allClear ? <ChecksPassed text="Simulated before you sign. No risks found for this recipient." /> : null}
          {review.warnings.map((warning) => (
            <WarningCard key={warning.id} severity={warning.severity} title={warning.title} detail={warning.detail} />
          ))}
          {apiSim && !apiSim.success && !willRevert ? (
            <WarningCard severity="critical" title="The Minerva simulation says this would fail" detail={apiSim.revert ?? "The transaction reverted when simulated against the latest block."} />
          ) : null}
          {apiSim?.risk.map((risk) => (
            <WarningCard
              key={`api-${risk.id}`}
              severity={risk.severity === "danger" ? "critical" : risk.severity === "warning" ? "review" : "info"}
              title={risk.title}
              detail={risk.detail}
            />
          ))}
          {criticalRisks.length > 0 && !willRevert ? (
            <AcknowledgeBox checked={acknowledged} onToggle={() => setAcknowledged((a) => !a)} label="I checked the recipient and accept the risk" />
          ) : null}
          {missingRequired ? (
            <WarningCard severity="critical" title="Missing transaction details" detail="Return to Send and enter a valid recipient and amount before reviewing." />
          ) : null}
          {insufficient ? (
            <WarningCard severity="warning" title="Insufficient funds" detail={`Balance ${formatBalanceWei(sim?.senderBalanceBeforeWei ?? 0n)} ${nativeSymbol} can't cover value + fee.`} />
          ) : null}
          {watchOnly ? (
            <WarningCard severity="review" title="Watch-only account" detail="This account cannot sign. Switch to a key-backed account." />
          ) : !walletUnlocked ? (
            <WarningCard severity="review" title="Unlock required" detail="Unlock Minerva Wallet before signing this PQ transaction." />
          ) : null}
          {submitError || snapshot.pqTxStatus === "error" ? (
            <WarningCard severity="review" title={earlierPending ? "Earlier transaction still pending" : "PQ transaction failed"} detail={submitError ?? snapshot.pqTxError ?? "Fund and deploy the Minerva Account before confirming."} />
          ) : null}
          <Text variant="caption" muted className="px-1">
            {review.disclaimer}
          </Text>
        </View>

        {hashLadder ? (
          <WarningCard
            severity="review"
            title="Hash-based account: one fee, no replacement"
            detail={`The wallet sets one fee with headroom for this transaction. ${HASH_LADDER_NO_REPLACEMENT_TEXT}`}
          />
        ) : (
          <View className="bg-mv-panel rounded-lg p-3.5 gap-3">
            <SectionLabel Icon={Fuel}>Network fee</SectionLabel>
            <FeeChoices
              options={[...feeLevels, { key: "custom" as FeeChoice, label: "Custom", sub: "gwei" }]}
              selected={feeChoice}
              onSelect={setFeeChoice}
            />
            {feeChoice === "custom" ? (
              <Input label="Max fee per gas (gwei)" placeholder="e.g. 2" value={customGwei} onChangeText={setCustomGwei} keyboardType="decimal-pad" />
            ) : null}
            <Text variant="caption" muted>
              You never pay more than the cap. The network charges its base fee plus the tip.
            </Text>
          </View>
        )}

        <Fold title="Technical details" Icon={Wrench} open={advanced} onToggle={() => setAdvanced((a) => !a)}>
          <DetailRow label="Signature" value={signatureLabel} />
          <DetailRow label="Recipient type" value={contractLabel} />
          <DetailRow label="Account nonce" value={nonceLabel ?? "—"} />
          <DetailRow label="Requesting app" value={review.requestingApp} />
          <DetailRow label="Contract call" value={review.call ? `${review.call.name}: ${review.call.summary}` : "None"} />
          <DetailRow label="Approvals" value={review.approval ? (review.approval.unlimited ? "Unlimited" : review.approval.amountWei.toString()) : "None"} />
          <DetailRow label="Balance change" value={review.balanceChanges.length === 0 ? "—" : review.balanceChanges.map((c) => c.label).join(", ")} />
          <DetailRow label="Account" value={snapshot.accountReady ? snapshot.account.address : "Loading"} mono />
          <DetailRow label="Target" value={target ?? "—"} mono />
          <DetailRow label="Value (wei)" value={parsedValueWei?.toString() ?? "—"} />
          <DetailRow label="Calldata" value={data === "0x" ? "none" : `${data.slice(0, 18)}… (${(data.length - 2) / 2} bytes)`} />
          <DetailRow label="Deployment" value={snapshot.deploymentLabel} />
          <DetailRow label="Gas estimate" value={sim?.gasEstimate !== undefined ? sim.gasEstimate.toString() : "—"} />
          <DetailRow label="Gas price" value={sim?.gasPriceWei !== undefined ? `${sim.gasPriceWei.toString()} wei` : "—"} />
          <DetailRow
            label="Fee caps"
            value={hashLadder ? "set by the wallet core (no bump)" : selectedFee ? `tip ${selectedFee.gasTipCap.toString()} / cap ${selectedFee.gasFeeCap.toString()} wei` : "node estimate"}
          />
          <DetailRow label="Total out" value={sim ? `${formatBalanceWei(sim.totalOutWei)} ${nativeSymbol}` : "—"} />
          <DetailRow label="Precompile" value={hashLadder ? "none (MHL-1 verified by consensus)" : snapshot.isMinervaDevnet ? "0x0000…4D00" : "n/a"} last />
        </Fold>

        <View className="flex-row items-center justify-center gap-2 px-4">
          {hashLadder ? <KeyRound size={14} color={colors.textMuted} strokeWidth={2.2} /> : <ShieldCheck size={14} color={colors.textMuted} strokeWidth={2.2} />}
          <Text variant="caption" muted className="text-center" style={{ fontSize: 12 }}>
            {hashLadder ? "Signed with a hash-based MHL-1 key" : "Signed with a quantum-safe ML-DSA-65 key"} on {snapshot.chainName}
          </Text>
        </View>

        <View className="gap-1.5">
          {!walletUnlocked && !watchOnly ? (
            <Button size="block" onPress={() => router.push("/unlock")}>
              Unlock
            </Button>
          ) : (
            <Button size="block" onPress={confirm} disabled={blockConfirm}>
              {snapshot.pqTxStatus === "requesting" ? "Signing…" : simulating ? "Simulating…" : dapp ? "Confirm" : "Confirm and send"}
            </Button>
          )}
          <Button size="block" variant="tertiary" onPress={reject}>
            {dapp ? "Reject" : "Cancel"}
          </Button>
        </View>
      </View>
    </PageContainer>
  );
}
