import { KeyRound, Star } from "lucide-react";

/** Violet star for an ML-DSA-65 account, mint key for a hash-based one. */
export function AccountAvatar({ keyType, size = 28 }: { keyType?: "mldsa65" | "hash-ladder"; size?: number }) {
  const hash = keyType === "hash-ladder";
  const Icon = hash ? KeyRound : Star;
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center shrink-0 text-mv-black ${hash ? "bg-mv-mint" : "bg-mv-violet"}`}
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.32) }}
    >
      <Icon size={Math.round(size * 0.55)} strokeWidth={2.6} />
    </span>
  );
}
