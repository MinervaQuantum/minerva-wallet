import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "tertiary" | "danger";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: Variant;
  size?: "default" | "block";
}

/** Bold direction: gold primary with dark ink, raised secondary, quiet tertiary,
 *  coral-tinted danger. No outlines; 48px tall, 16px corners. */
const containerClass: Record<Variant, string> = {
  primary: "bg-mv-accent text-mv-accent-ink hover:brightness-95 active:brightness-90",
  secondary: "bg-mv-raised text-mv-bone hover:brightness-110",
  tertiary: "bg-transparent text-mv-mist hover:text-mv-bone",
  danger: "bg-crit/15 text-crit hover:bg-crit/25",
};

export function Button({ children, variant = "primary", size = "default", className = "", type = "button", ...rest }: Props) {
  const widthClass = size === "block" ? "w-full" : "";
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 h-12 min-h-[40px] rounded-[16px] px-6 text-sm font-bold transition disabled:opacity-40 disabled:cursor-not-allowed ${containerClass[variant]} ${widthClass} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
