import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";

/**
 * The full address in mono, with the first and last characters in bold gold. Those are the
 * parts people compare when they check an address, so they stand out.
 */
export function CheckAddress({ address, head = 6, tail = 4, color = colors.text, highlight = colors.accent }: { address: string; head?: number; tail?: number; color?: string; highlight?: string }) {
  const start = address.slice(0, head);
  const middle = address.slice(head, Math.max(head, address.length - tail));
  const end = address.length > head ? address.slice(Math.max(head, address.length - tail)) : "";
  return (
    <Text variant="mono" selectable style={{ color, fontSize: 15, lineHeight: 23 }}>
      <Text variant="mono" weight="bold" style={{ color: highlight, fontSize: 15 }}>
        {start}
      </Text>
      {middle}
      <Text variant="mono" weight="bold" style={{ color: highlight, fontSize: 15 }}>
        {end}
      </Text>
    </Text>
  );
}
