import type { ReactNode } from "react";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-bold text-mv-mist pl-1">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

export const inputClass =
  "w-full h-12 rounded-[16px] bg-mv-panel px-4 text-sm text-mv-bone placeholder:text-mv-mist outline-none focus:ring-2 focus:ring-mv-accent/60 disabled:opacity-50";

/** A 40px square icon button for toolbars and list rows. */
export const iconButtonClass =
  "inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-[12px] text-mv-mist hover:text-mv-bone hover:bg-mv-raised disabled:opacity-30 disabled:hover:bg-transparent";

/** Small uppercase heading above a group of rows. */
export function SectionLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`px-1 text-[11px] font-extrabold tracking-[0.1em] uppercase text-mv-mist ${className}`}>{children}</div>
  );
}
