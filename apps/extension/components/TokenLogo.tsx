import { MINERVA_HEAD_SRC, MRV_COIN_SRC } from "./brand";

export type ChainBadge = "minerva" | "robinhood" | undefined;

function EthMark({ size }: { size: number }) {
  return (
    <svg width={size * 0.48} height={size * 0.72} viewBox="0 0 20 32" aria-hidden="true">
      <path d="M10 0L0 16.3 10 22.2 20 16.3z" fill="#ffffff" />
      <path d="M10 0v22.2L0 16.3z" fill="#dfe4fb" />
      <path d="M10 24.1L0 18.2 10 32l10-13.8z" fill="#ffffff" />
      <path d="M10 24.1V32L0 18.2z" fill="#dfe4fb" />
    </svg>
  );
}

/** The small chain mark in a logo's corner: the Minerva head, or the Robinhood Chain stand-in. */
export function ChainMark({ chain, size, ring = "#1b1824", inline = false }: { chain: "minerva" | "robinhood"; size: number; ring?: string; inline?: boolean }) {
  const style = {
    width: size,
    height: size,
    borderRadius: Math.round(size / 3),
    border: inline ? undefined : `2px solid ${ring}`,
  };
  const position = inline ? "" : "absolute -right-[3px] -bottom-[3px]";
  if (chain === "minerva") {
    return <img src={MINERVA_HEAD_SRC} alt="on Minerva" className={`${position} block`} style={style} />;
  }
  return (
    // Stand-in until the official Robinhood Chain logo is available.
    <span
      title="Robinhood Chain"
      className={`${position} flex items-center justify-center bg-mv-robinhood text-mv-black font-extrabold`}
      style={{ ...style, fontSize: Math.max(6, Math.round(size * 0.42)) }}
    >
      RH
    </span>
  );
}

/** Token logo with its chain badge: MRV and ETH draw their marks, others their first letter. */
export function TokenLogo({
  symbol,
  chain = "minerva",
  size = 36,
  ring,
}: {
  symbol: string;
  chain?: ChainBadge;
  size?: number;
  /** Colour of the badge ring: the surface the logo sits on. */
  ring?: string;
}) {
  const key = symbol.toLowerCase();
  const badge = Math.round(size * 0.44);
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      {key === "mrv" ? (
        <img src={MRV_COIN_SRC} alt="MRV" className="block rounded-full" style={{ width: size, height: size }} />
      ) : key === "eth" || key === "weth" ? (
        <span className="flex items-center justify-center rounded-full bg-[#627eea]" style={{ width: size, height: size }}>
          <EthMark size={size} />
        </span>
      ) : (
        <span
          className="flex items-center justify-center rounded-full bg-mv-raised text-mv-bone font-display font-bold"
          style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
        >
          {symbol.slice(0, 1).toUpperCase() || "?"}
        </span>
      )}
      {chain ? <ChainMark chain={chain} size={badge} ring={ring} /> : null}
    </span>
  );
}
