import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  className?: string;
}

/** A panel surface: separated by colour, not by a hairline. */
export function Card({ children, className = "" }: Props) {
  return <div className={`bg-mv-panel rounded-[20px] p-4 ${className}`}>{children}</div>;
}
