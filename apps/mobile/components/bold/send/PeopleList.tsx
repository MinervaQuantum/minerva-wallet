import { Pressable, View } from "react-native";
import { BookUser, ChevronRight, Clock } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { Text } from "@/components/Text";
import { SectionLabel, shortAddress } from "./parts";

export interface Person {
  key: string;
  address: string;
  /** Contact name; recent recipients have none. */
  name?: string;
}

const TILE_COLORS = [colors.mint, colors.violetSoft, colors.coral];

function PersonRow({ person, index, selected, onPick }: { person: Person; index: number; selected: boolean; onPick: (address: string) => void }) {
  const initial = person.name ? person.name.trim().slice(0, 1).toUpperCase() : person.address.slice(2, 3).toUpperCase();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Send to ${person.name ?? person.address}`}
      onPress={() => onPick(person.address)}
      className={`flex-row items-center gap-3 rounded-lg px-2 py-1.5 min-h-[52px] ${selected ? "bg-mv-panel" : "active:bg-mv-panel"}`}
    >
      <View className="w-10 h-10 rounded-md items-center justify-center" style={{ backgroundColor: TILE_COLORS[index % TILE_COLORS.length] }}>
        <Text weight="bold" style={{ color: colors.background, fontSize: 15 }}>
          {initial}
        </Text>
      </View>
      <View className="flex-1">
        <Text variant="body-lg" weight="semibold" numberOfLines={1}>
          {person.name ?? shortAddress(person.address)}
        </Text>
        <Text variant="caption" muted style={{ fontSize: 12 }}>
          {person.name ? shortAddress(person.address) : "Sent before"}
        </Text>
      </View>
      <ChevronRight size={16} color={colors.textMuted} strokeWidth={2.4} />
    </Pressable>
  );
}

/** Saved contacts and recent recipients, one tap fills the "To" field. */
export function PeopleList({ contacts, recent, current, onPick }: { contacts: Person[]; recent: Person[]; current: string; onPick: (address: string) => void }) {
  const isCurrent = (address: string) => address.toLowerCase() === current.trim().toLowerCase();
  return (
    <View className="gap-3">
      {contacts.length > 0 ? (
        <View className="gap-1">
          <SectionLabel Icon={BookUser}>Address book</SectionLabel>
          {contacts.map((person, i) => (
            <PersonRow key={person.key} person={person} index={i} selected={isCurrent(person.address)} onPick={onPick} />
          ))}
        </View>
      ) : null}
      {recent.length > 0 ? (
        <View className="gap-1">
          <SectionLabel Icon={Clock}>Recent</SectionLabel>
          {recent.map((person, i) => (
            <PersonRow key={person.key} person={person} index={i + contacts.length} selected={isCurrent(person.address)} onPick={onPick} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
