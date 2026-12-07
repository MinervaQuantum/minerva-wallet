import { ReactNode } from "react";
import { View, ViewProps } from "react-native";

interface Props extends ViewProps {
  children: ReactNode;
  /** Hero variant: stronger hairline border + larger radius. */
  hero?: boolean;
}

/** Bold direction: a filled card surface, no hairline; rounded 20 (hero: 28). */
export function Card({ children, hero = false, className, ...rest }: Props) {
  const base = hero
    ? "bg-mv-panel rounded-xxl p-5"
    : "bg-mv-panel rounded-lg p-4";
  return (
    <View className={`${base} ${className ?? ""}`} {...rest}>
      {children}
    </View>
  );
}
