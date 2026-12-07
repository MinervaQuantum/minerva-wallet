import { useEffect, useState } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import { checkForUpdate, type UpdateCheck } from "@minerva/core";
import { IconTile } from "./IconTile";

function installedVersion(): string {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return "0.0.0";
  }
}

/** Shows a one-line notice when the signed release manifest lists a newer extension. */
export function UpdateNotice() {
  const [result, setResult] = useState<UpdateCheck | null>(null);

  useEffect(() => {
    let cancelled = false;
    checkForUpdate(installedVersion())
      .then((r) => {
        if (!cancelled) setResult(r);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  if (!result?.updateAvailable) return null;
  return (
    <a
      href={result.manifest.baseUrl}
      target="_blank"
      rel="noreferrer noopener"
      className="flex items-center gap-3 rounded-[18px] bg-mv-accent/10 p-3 text-mv-bone hover:bg-mv-accent/15"
    >
      <IconTile Icon={Sparkles} tone="accent" size={32} />
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-bold">Minerva Wallet {result.latest} is available</span>
        <span className="block text-xs text-mv-mist">
          You have {result.current}. Downloads are signed with ML-DSA-65.
        </span>
      </span>
      <ChevronRight size={16} className="text-mv-mist shrink-0" />
    </a>
  );
}
