import { useEffect, useState } from "react";
import { isHashLadderActive } from "@minerva/evm";
import type { HashLadderAvailability } from "@/lib/hashLadder";
import { rpcUrlForChain } from "@/lib/dapp/walletContext";

/** Whether `chainId` admits hash-based (MHL-1) accounts, and its fork block if one is scheduled. */
export function useHashLadderAvailability(chainId: number, rpcUrl?: string): HashLadderAvailability {
  const [availability, setAvailability] = useState<HashLadderAvailability>({ active: false, checking: true });

  useEffect(() => {
    let cancelled = false;
    setAvailability({ active: false, checking: true });
    void isHashLadderActive({ chainId, rpcUrl: rpcUrl ?? rpcUrlForChain(chainId) }).then((result) => {
      if (!cancelled) setAvailability(result);
    });
    return () => {
      cancelled = true;
    };
  }, [chainId, rpcUrl]);

  return availability;
}
