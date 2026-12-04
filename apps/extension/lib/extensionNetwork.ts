/**
 * The extension's active network.
 *
 * Every surface follows one stored choice: the popup reads balances and activity on it, the
 * background answers eth_chainId with it, proxies RPC calls to it and signs dapp transactions
 * for it. Switching is a storage write; `chrome.storage.onChanged` tells every other context,
 * and the background announces `chainChanged` to connected sites.
 *
 * Account profiles keep the chain id they were last used on, but that value is advisory: the
 * ML-DSA key and the account address are the same on every Minerva network, so a profile created
 * on the testnet signs for the mainnet once the active network says so.
 */

import {
  MINERVA_DEFAULT_CHAIN_ID,
  MINERVA_DEVNET_CHAIN_ID,
  MINERVA_MAINNET_CHAIN_ID,
  MINERVA_TESTNET_CHAIN_ID,
  defaultMinervaRpcUrl,
  getChainDefinition,
  supportedChainId,
} from "@minerva/evm";

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;

/** The network a fresh install starts on: the build's pinned chain, the mainnet by default. */
export const BUILD_CHAIN_ID: number = supportedChainId(env?.PLASMO_PUBLIC_MINERVA_CHAIN_ID ?? MINERVA_DEFAULT_CHAIN_ID);
const BUILD_RPC_URL = env?.PLASMO_PUBLIC_MINERVA_RPC_URL;

export const ACTIVE_CHAIN_STORAGE_KEY = "minerva:active-chain.v1";

export interface SelectableNetwork {
  chainId: number;
  name: string;
  testnet: boolean;
}

/** The networks the switcher offers: mainnet and testnet, plus the devnet for devnet builds. */
export function selectableNetworks(): SelectableNetwork[] {
  const ids = [MINERVA_MAINNET_CHAIN_ID, MINERVA_TESTNET_CHAIN_ID];
  if (BUILD_CHAIN_ID === MINERVA_DEVNET_CHAIN_ID) ids.push(MINERVA_DEVNET_CHAIN_ID);
  return ids.map((chainId) => ({ chainId, name: chainLabel(chainId), testnet: chainId !== MINERVA_MAINNET_CHAIN_ID }));
}

export function isSelectableChainId(chainId: number): boolean {
  return selectableNetworks().some((n) => n.chainId === chainId);
}

export function chainLabel(chainId: number): string {
  return getChainDefinition(chainId)?.name ?? `Chain ${chainId}`;
}

export function chainIdHex(chainId: number): string {
  return `0x${chainId.toString(16)}`;
}

/** Parses an EIP-155 chain id given as a hex string, a decimal string or a number. */
export function parseChainId(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isSafeInteger(value) && value > 0 ? value : undefined;
  if (typeof value !== "string" || value.length === 0) return undefined;
  const parsed = value.startsWith("0x") || value.startsWith("0X") ? Number.parseInt(value, 16) : Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}

/** The JSON-RPC endpoint for a network; a build-time RPC override applies to the build's chain only. */
export function activeRpcUrl(chainId: number): string {
  if (chainId === BUILD_CHAIN_ID && BUILD_RPC_URL) return BUILD_RPC_URL;
  return defaultMinervaRpcUrl(chainId);
}

function storageArea(): chrome.storage.StorageArea | undefined {
  return (globalThis as { chrome?: typeof chrome }).chrome?.storage?.local;
}

export async function readActiveChainId(): Promise<number> {
  const area = storageArea();
  if (!area) return BUILD_CHAIN_ID;
  try {
    const stored = (await area.get(ACTIVE_CHAIN_STORAGE_KEY))[ACTIVE_CHAIN_STORAGE_KEY];
    const parsed = parseChainId(stored);
    return parsed !== undefined && isSelectableChainId(parsed) ? parsed : BUILD_CHAIN_ID;
  } catch {
    return BUILD_CHAIN_ID;
  }
}

export async function writeActiveChainId(chainId: number): Promise<void> {
  if (!isSelectableChainId(chainId)) throw new Error(`Unsupported Minerva network ${chainId}.`);
  const area = storageArea();
  if (!area) throw new Error("Extension storage is unavailable.");
  await area.set({ [ACTIVE_CHAIN_STORAGE_KEY]: chainId });
}

/** Calls `listener` with the new chain id whenever any context switches the network. */
export function onActiveChainChange(listener: (chainId: number) => void): () => void {
  const handler = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area !== "local" || !changes[ACTIVE_CHAIN_STORAGE_KEY]) return;
    const parsed = parseChainId(changes[ACTIVE_CHAIN_STORAGE_KEY].newValue);
    listener(parsed !== undefined && isSelectableChainId(parsed) ? parsed : BUILD_CHAIN_ID);
  };
  chrome.storage.onChanged.addListener(handler);
  return () => chrome.storage.onChanged.removeListener(handler);
}

/** The same profile bound to the active network. */
export function withActiveChain<T extends { chainId: number }>(profile: T, chainId: number): T {
  return profile.chainId === chainId ? profile : { ...profile, chainId };
}
