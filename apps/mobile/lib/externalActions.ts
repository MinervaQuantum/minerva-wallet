import { Alert, Linking, Platform, Share } from "react-native";
import { readinessScore, type MinervaAccount } from "@minerva/core";
import { MINERVA_TESTNET_CHAIN_ID, explorerTxUrl as minervaExplorerTxUrl } from "@minerva/evm";
import type { WalletActivityItem } from "@/lib/walletActivity";

interface DebugBundleInput {
  account: MinervaAccount;
  latestUserOperation?: Record<string, unknown>;
  logs?: string[];
  chainConfig?: Record<string, unknown>;
  diagnostics?: Record<string, unknown>;
  activity?: WalletActivityItem[];
}

function stringifyPayload(payload: unknown): string {
  return JSON.stringify(payload, (_key, value) => (typeof value === "bigint" ? value.toString() : value), 2);
}

async function shareText(title: string, message: string) {
  try {
    await Share.share({ title, message });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "The system share sheet could not be opened.";
    Alert.alert("Share unavailable", detail);
  }
}

export function buildReadinessReport(account: MinervaAccount) {
  return {
    generatedAt: new Date().toISOString(),
    account: {
      label: account.label,
      address: account.address,
      chainId: account.chainId,
      deployed: account.deployed,
    },
    security: account.security,
    readinessScore: readinessScore(account.security),
    notes: [
      "Minerva readiness comes from smart-account validation logic, not the 0x address format.",
      "This report is generated from the current Minerva Wallet runtime state.",
    ],
  };
}

export async function shareReadinessReport(account: MinervaAccount) {
  await shareText("Minerva readiness report", stringifyPayload(buildReadinessReport(account)));
}

export async function shareDebugBundle(input: DebugBundleInput) {
  const bundle = {
    generatedAt: new Date().toISOString(),
    build: "runtime",
    account: {
      label: input.account.label,
      address: input.account.address,
      chainId: input.account.chainId,
      deployed: input.account.deployed,
      security: input.account.security,
    },
    chainConfig: input.chainConfig ?? null,
    diagnostics: input.diagnostics ?? null,
    recentActivity: (input.activity ?? []).slice(0, 20).map((item) => ({
      id: item.id,
      type: item.type,
      title: item.title,
      detail: item.detail,
      status: item.status,
      source: item.source,
      direction: item.direction,
      hash: item.hash,
      blockNumber: item.blockNumber,
      labels: item.labels,
      occurredAt: item.occurredAt,
      explorerUrl: item.explorerUrl,
    })),
    latestUserOperation: input.latestUserOperation ?? null,
    logs: input.logs ?? [],
    redactions: [
      "No passcodes are exported.",
      "No private ML-DSA keys are exported.",
      "No Recovery Kit payloads are exported.",
      "No encrypted vault blobs are exported.",
    ],
  };

  await shareText("Minerva debug bundle", stringifyPayload(bundle));
}

type TauriInvoke = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

function tauriInvoke(): TauriInvoke | undefined {
  return (globalThis as { __TAURI__?: { core?: { invoke?: TauriInvoke } } }).__TAURI__?.core?.invoke;
}

/**
 * Hands the Recovery Kit to the user and resolves only once it really left the app; it throws
 * otherwise, so the caller never marks the wallet as backed up when nothing was saved.
 *  - Desktop (Tauri): the system save dialog, through the `save_text_file` command. The Linux and
 *    Windows webviews have no Web Share API, so Share.share silently did nothing there.
 *  - Browser: the Web Share API when the browser has one, a file download otherwise.
 *  - iOS and Android: the system share sheet.
 */
export async function shareMinervaDevPQBackup(payload: string) {
  const fileName = `minerva-recovery-kit-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === "web") {
    const invoke = tauriInvoke();
    if (invoke) {
      const saved = await invoke<boolean>("save_text_file", { fileName, contents: payload });
      if (!saved) throw new Error("Export cancelled. Nothing was saved, so the wallet is not marked as backed up.");
      return;
    }
    const nav = globalThis.navigator as Navigator | undefined;
    if (typeof nav?.share === "function") {
      try {
        await nav.share({ title: "Minerva Recovery Kit", text: payload });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          throw new Error("Export cancelled. Nothing was saved, so the wallet is not marked as backed up.");
        }
        // Fall through to a download when the share target refuses the payload.
      }
    }
    const doc = (globalThis as { document?: Document }).document;
    if (!doc) throw new Error("This browser cannot save files.");
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const link = doc.createElement("a");
    link.href = url;
    link.download = fileName;
    doc.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return;
  }
  const result = await Share.share({ title: "Minerva Recovery Kit", message: payload });
  if (result.action === Share.dismissedAction) {
    throw new Error("Export cancelled. Nothing was shared, so the wallet is not marked as backed up.");
  }
}

export function explorerTxUrl(hash: string, chainId: number = MINERVA_TESTNET_CHAIN_ID): string {
  return minervaExplorerTxUrl(hash, chainId);
}

/** Opens a link outside the app: the system browser on desktop (Tauri shell, permitted by the
 *  `shell:allow-open` capability), a new tab on the web, the OS handler on iOS and Android. */
export async function openExternalUrl(url: string) {
  try {
    const invoke = Platform.OS === "web" ? tauriInvoke() : undefined;
    if (invoke && /^https:\/\//.test(url)) {
      try {
        await invoke("plugin:shell|open", { path: url });
        return;
      } catch {
        // Fall back to the webview's own handling below.
      }
    }
    await Linking.openURL(url);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "The link could not be opened on this device.";
    Alert.alert("Link unavailable", detail);
  }
}
