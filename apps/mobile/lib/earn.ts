import { useCallback, useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  bridgeRewardsApiUrl,
  fetchBridgeLpPosition,
  fetchBridgeReferralSummary,
  fetchBridgeRewardsStats,
  type BridgeLpPosition,
  type BridgeReferralSummary,
  type BridgeRewardsStats,
} from "@minerva/evm";
import { accountAddress, listAccounts } from "@/lib/accounts";
import { getSelectedChainId } from "@/lib/networkPreference";
import { configuredMinervaChainId } from "@/lib/runtimeConfig";
import { onWalletChange } from "@/lib/walletEvents";

/** The Robinhood Chain address the Earn tab reads the LP position and referral link for. */
const STORAGE_KEY = "minerva.wallet.earn.robinhood-address.v1";

export async function getEarnAddress(): Promise<string | undefined> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw && /^0x[0-9a-fA-F]{40}$/.test(raw) ? raw : undefined;
}

export async function setEarnAddress(address: string | undefined): Promise<void> {
  if (address) await AsyncStorage.setItem(STORAGE_KEY, address);
  else await AsyncStorage.removeItem(STORAGE_KEY);
}

/** Addresses of the wallet's own key-backed Minerva accounts (watch-only ones are not ours). */
export async function ownMinervaAddresses(): Promise<string[]> {
  const records = await listAccounts({ includeHidden: true });
  const addresses = await Promise.all(records.filter((r) => r.kind === "pq").map((r) => accountAddress(r).catch(() => undefined)));
  return addresses.filter((a): a is `0x${string}` => typeof a === "string");
}

/** The active network, resolved the same way as the account snapshot, without its mainnet default
 *  flashing first: undefined until known. */
export function useActiveChainId(): number | undefined {
  const [chainId, setChainId] = useState<number | undefined>();
  useEffect(() => {
    let alive = true;
    const read = () =>
      getSelectedChainId()
        .catch(() => undefined)
        .then((selected) => {
          if (alive) setChainId(selected ?? configuredMinervaChainId());
        });
    void read();
    const off = onWalletChange(() => void read());
    return () => {
      alive = false;
      off();
    };
  }, []);
  return chainId;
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

/**
 * Live data for the Earn tab: pool stats, and the LP position and referral summary for the saved
 * Robinhood Chain address. Mainnet only: on any other network nothing is fetched. A failed refresh
 * keeps the last data and reports the error so the screen can offer a retry.
 */
export function useEarnData(chainId: number | undefined, address: string | undefined) {
  const enabled = bridgeRewardsApiUrl(chainId) !== undefined;
  const [stats, setStats] = useState<Loadable<BridgeRewardsStats>>(idle);
  const [position, setPosition] = useState<Loadable<BridgeLpPosition>>(idle);
  const [referral, setReferral] = useState<Loadable<BridgeReferralSummary>>(idle);
  // Answers for an address the user has since changed are dropped.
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

  // A new address (or none) starts from nothing rather than showing another address's numbers.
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
