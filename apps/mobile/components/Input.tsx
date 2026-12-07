import { ReactNode, useState } from "react";
import { TextInput, TextInputProps, View } from "react-native";
import { Text } from "./Text";
import { colors } from "@minerva/ui-tokens";

interface Props extends TextInputProps {
  label?: string;
  /** A control drawn inside the field on the right, e.g. a show/hide eye or a paste button. */
  trailing?: ReactNode;
}

/** Bold direction: a filled card-colour field, rounded 20; focus shows a gold outline. */
export function Input({ label, trailing, className, onFocus, onBlur, ...rest }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View className="gap-1.5">
      {label ? (
        <Text variant="label" muted>
          {label}
        </Text>
      ) : null}
      {trailing ? (
        <View className="flex-row items-center">
          <TextInput
            className={`flex-1 h-14 pl-4 pr-14 bg-mv-panel rounded-lg border-2 text-body-lg text-mv-bone ${focused ? "border-mv-accent" : "border-transparent"} ${className ?? ""}`}
            placeholderTextColor={colors.textMuted}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            {...rest}
          />
          <View className="absolute right-1.5 h-14 justify-center">{trailing}</View>
        </View>
      ) : (
        <TextInput
          className={`h-14 px-4 bg-mv-panel rounded-lg border-2 text-body-lg text-mv-bone ${focused ? "border-mv-accent" : "border-transparent"} ${className ?? ""}`}
          placeholderTextColor={colors.textMuted}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
      )}
    </View>
  );
}
