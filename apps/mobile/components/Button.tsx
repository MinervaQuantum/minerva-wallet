import { ReactNode } from "react";
import { Pressable, PressableProps, View } from "react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "./Text";

type Variant = "primary" | "secondary" | "tertiary" | "danger";
type Size = "default" | "block";

interface Props extends PressableProps {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
}

/** Bold direction: gold primary with dark ink, a filled card-colour secondary, transparent
 *  tertiary, crit-outlined danger. Rounded 20, h-12 (block: h-14). */
const containerClass: Record<Variant, string> = {
  primary: "bg-mv-accent active:bg-[#d9a93a]",
  secondary: "bg-mv-panel active:bg-mv-raised",
  tertiary: "bg-transparent",
  danger: "bg-transparent border border-crit",
};

const labelClass: Record<Variant, string> = {
  primary: "text-mv-accent-ink",
  secondary: "text-mv-bone",
  tertiary: "text-mv-mist",
  danger: "text-crit",
};

const labelColor: Record<Variant, string> = {
  primary: colors.accentInk,
  secondary: colors.text,
  tertiary: colors.textMuted,
  danger: colors.crit,
};

export function Button({ children, variant = "primary", size = "default", className, disabled, ...rest }: Props) {
  const widthClass = size === "block" ? "w-full h-14" : "h-12";
  const opacity = disabled ? "opacity-40" : "";
  return (
    <Pressable
      disabled={disabled}
      className={`rounded-lg items-center justify-center px-8 ${containerClass[variant]} ${widthClass} ${opacity} ${className ?? ""}`}
      {...rest}
    >
      <View>
        <Text variant="body-lg" weight="bold" className={labelClass[variant]} style={{ color: labelColor[variant] }}>
          {children}
        </Text>
      </View>
    </Pressable>
  );
}
