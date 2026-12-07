/**
 * Earn view state: the saved Robinhood Chain address (chrome.storage.local) and the live numbers
 * from the bridge rewards API. Read-only: the wallet cannot sign on Robinhood Chain, so deposits,
 * withdrawals and referral setup open the bridge web pages in a browser tab.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  bridgeRewardsApiUrl,
  fetchBridgeLpPosition,
  fetchBridgeReferralSummary,
  fetchBridgeRewardsStats,
  type BridgeLpPosition,
  type BridgeReferralSummary,
  type BridgeRewardsStats,
} from "@minerva/evm";

export const EARN_ADDRESS_STORAGE_KEY = "minerva:earn-robinhood-address.v1";

function storageArea(): chrome.storage.StorageArea | undefined {
  return (globalThis as { chrome?: typeof chrome }).chrome?.storage?.local;
}

export async function readEarnAddress(): Promise<string | undefined> {
  const area = storageArea();
  if (!area) return undefined;
  try {
    const stored = (await area.get(EARN_ADDRESS_STORAGE_KEY))[EARN_ADDRESS_STORAGE_KEY];
    return typeof stored === "string" && /^0x[0-9a-fA-F]{40}$/.test(stored) ? stored : undefined;
  } catch {
    return undefined;
  }
}

export async function writeEarnAddress(address: string | undefined): Promise<void> {
  const area = storageArea();
  if (!area) throw new Error("Extension storage is unavailable.");
  if (address) await area.set({ [EARN_ADDRESS_STORAGE_KEY]: address });
  else await area.remove(EARN_ADDRESS_STORAGE_KEY);
}

/** Opens a page in a new browser tab, where a Robinhood Chain wallet such as MetaMask can sign. */
export function openExternalTab(url: string) {
  const tabs = (globalThis as { chrome?: typeof chrome }).chrome?.tabs;
  if (tabs?.create) void tabs.create({ url, active: true });
  else window.open(url, "_blank", "noopener,noreferrer");
}

export interface Loadable<T> {
  data?: T;
  /** Set when the last refresh failed; `data` keeps the previous answer. */
  error?: string;
  loading: boolean;
}

const idle = { loading: false } as const;

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

/** Pool stats plus the LP position and referral summary for `address`. Mainnet only. */
export function useEarnData(chainId: number, address: string | undefined) {
  const enabled = bridgeRewardsApiUrl(chainId) !== undefined;
  const [stats, setStats] = useState<Loadable<BridgeRewardsStats>>(idle);
  const [position, setPosition] = useState<Loadable<BridgeLpPosition>>(idle);
  const [referral, setReferral] = useState<Loadable<BridgeReferralSummary>>(idle);
  const addressRef = useRef(address);
  addressRef.current = address;

  const loadStats = useCallback(async () => {
    if (!enabled) return;
    setStats((s) => ({ ...s, loading: true }));
    try {
      const data = await fetchBridgeRewardsStats();
      setStats({ data, loading: false });
    } catch (error) {
      setStats((s) => ({ data: s.data, error: message(error), loading: false }));
    }
  }, [enabled]);

  const loadAccount = useCallback(async () => {
    if (!enabled || !address) return;
    setPosition((s) => ({ ...s, loading: true }));
    setReferral((s) => ({ ...s, loading: true }));
    const [lp, ref] = await Promise.allSettled([fetchBridgeLpPosition(address), fetchBridgeReferralSummary(address)]);
    if (addressRef.current !== address) return;
    setPosition((s) => (lp.status === "fulfilled" ? { data: lp.value, loading: false } : { data: s.data, error: message(lp.reason), loading: false }));
    setReferral((s) => (ref.status === "fulfilled" ? { data: ref.value, loading: false } : { data: s.data, error: message(ref.reason), loading: false }));
  }, [enabled, address]);

  useEffect(() => {
    setPosition(idle);
    setReferral(idle);
  }, [address, enabled]);

  useEffect(() => {
    if (!enabled) setStats(idle);
  }, [enabled]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  const refresh = useCallback(async () => {
    await Promise.all([loadStats(), loadAccount()]);
  }, [loadStats, loadAccount]);

  return { enabled, stats, position, referral, refresh };
}
