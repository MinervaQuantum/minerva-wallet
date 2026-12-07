import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Bookmark, Compass, Globe, Link2, QrCode, Trash2 } from "lucide-react-native";
import { colors } from "@minerva/ui-tokens";
import { PageContainer } from "@/components/PageContainer";
import { PageHeader } from "@/components/PageHeader";
import { Text } from "@/components/Text";
import { Badge } from "@/components/Badge";
import { WarningCard } from "@/components/WarningCard";
import { IconTile } from "@/components/bold/IconTile";
import { ActionButton } from "@/components/bold/settings/ActionButton";
import { GroupRow, SettingsGroup } from "@/components/bold/settings/SettingsGroup";
import { ConnectedSiteRow } from "@/components/dapp/ConnectedSiteRow";
import { hostOf, removeBookmark, SUGGESTED_LINKS } from "@/lib/dapp/bookmarks";
import { removeDappSession } from "@/lib/dapp/sessions";
import { useBookmarks, useDappSessions, useWalletConnect } from "@/lib/dapp/useDappSessions";
import { disconnectWalletConnectSession, walletConnectChainNames } from "@/lib/dapp/walletconnect";

function openBrowser(url?: string) {
  router.push(url ? { pathname: "/dapp-browser" as never, params: { url } } : ("/dapp-browser" as never));
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diff)) return "";
  const minutes = Math.round(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/**
 * Apps tab: the in-app dapp browser, bookmarks, connected sites (browser sessions) and
 * WalletConnect sessions. Desktop dapps are served by the browser extension.
 */
export default function Apps() {
  const { sessions } = useDappSessions();
  const { bookmarks } = useBookmarks();
  const wc = useWalletConnect(true);

  return (
    <PageContainer>
      <PageHeader title="Apps" />

      <View className="gap-5">
        <View className="bg-mv-panel rounded-xxl p-5 gap-4">
          <View className="flex-row items-center gap-3">
            <View className="w-14 h-14 rounded-lg bg-mv-accent items-center justify-center">
              <Compass size={28} color={colors.accentInk} strokeWidth={2.4} />
            </View>
            <View className="flex-1">
              <Text variant="title" weight="bold">
                Dapp browser
              </Text>
              <Text variant="caption" muted>
                Open Minerva dapps with your wallet connected
              </Text>
            </View>
          </View>
          <Text variant="body" muted>
            Sites see a Minerva Wallet provider (EIP-1193 and EIP-6963). You review every connection, signature and transaction on this
            device before anything is shared or sent.
          </Text>
          <ActionButton label="Open browser" Icon={Compass} onPress={() => openBrowser()} />
        </View>

        <SettingsGroup title={bookmarks.length > 0 ? "Bookmarks" : "Suggested"}>
          {bookmarks.length > 0
            ? bookmarks.map((bookmark) => (
                <GroupRow
                  key={bookmark.url}
                  Icon={Bookmark}
                  tone="accent"
                  label={bookmark.title}
                  detail={hostOf(bookmark.url)}
                  onPress={() => openBrowser(bookmark.url)}
                  chevron={false}
                  trailing={
                    <Pressable
                      onPress={() => void removeBookmark(bookmark.url)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove bookmark ${bookmark.title}`}
                      className="w-11 h-11 rounded-md items-center justify-center active:bg-mv-raised"
                    >
                      <Trash2 size={18} color={colors.textMuted} strokeWidth={2.2} />
                    </Pressable>
                  }
                />
              ))
            : SUGGESTED_LINKS.map((link) => (
                <GroupRow key={link.url} Icon={Globe} tone="violet" label={link.title} detail={link.detail} onPress={() => openBrowser(link.url)} />
              ))}
        </SettingsGroup>

        <SettingsGroup title="Connected sites" trailing={<Badge label={String(sessions.length)} color="neutral" />}>
          {sessions.length === 0 ? (
            <View className="flex-row items-center gap-3 py-3">
              <IconTile Icon={Globe} tone="raised" size={36} />
              <Text variant="body" muted className="flex-1">
                No sites are connected. Approve a connection in the browser and it shows up here.
              </Text>
            </View>
          ) : (
            <View>
              {sessions.map((session, index) => (
              <ConnectedSiteRow
                key={session.origin}
                name={session.name}
                origin={session.origin}
                iconUrl={session.iconUrl}
                source="browser"
                detail={`${session.accounts.length} account${session.accounts.length === 1 ? "" : "s"} · last used ${relativeTime(session.lastUsedAt)}`}
                onPress={() => openBrowser(session.origin)}
                onDisconnect={() => void removeDappSession(session.origin)}
                last={index === sessions.length - 1}
              />
              ))}
            </View>
          )}
        </SettingsGroup>

        <SettingsGroup
          title="WalletConnect"
          trailing={
            <Badge
              label={!wc.configured ? "not configured" : wc.status === "ready" ? "ready" : wc.status === "error" ? "error" : wc.status}
              color={!wc.configured ? "neutral" : wc.status === "ready" ? "positive" : wc.status === "error" ? "warning" : "review"}
            />
          }
        >
          {!wc.configured ? (
            <View className="flex-row items-start gap-3 py-3">
              <IconTile Icon={Link2} tone="raised" size={36} />
              <Text variant="body" muted className="flex-1">
                WalletConnect is not set up in this build. Set EXPO_PUBLIC_WALLETCONNECT_PROJECT_ID to pair with desktop dapps from this phone.
              </Text>
            </View>
          ) : (
            <View className="py-3 gap-3">
              {wc.status === "error" && wc.error ? <WarningCard severity="warning" title="WalletConnect could not start" detail={wc.error} /> : null}
              {wc.sessions.length === 0 ? (
                <View className="flex-row items-center gap-3">
                  <IconTile Icon={Link2} tone="raised" size={36} />
                  <Text variant="body" muted className="flex-1">
                    No active WalletConnect sessions.
                  </Text>
                </View>
              ) : (
                <View>
                  {wc.sessions.map((session, index) => (
                    <ConnectedSiteRow
                      key={session.topic}
                      name={session.name}
                      origin={session.url || "walletconnect"}
                      iconUrl={session.iconUrl}
                      source="walletconnect"
                      detail={walletConnectChainNames(session.chainIds) || undefined}
                      onDisconnect={() => void disconnectWalletConnectSession(session.topic).catch(() => undefined)}
                      last={index === wc.sessions.length - 1}
                    />
                  ))}
                </View>
              )}
              <ActionButton
                variant="secondary"
                label="Scan or paste a WalletConnect code"
                Icon={QrCode}
                onPress={() => router.push("/walletconnect-pair" as never)}
              />
            </View>
          )}
        </SettingsGroup>

        <WarningCard
          severity="info"
          title="Desktop dapps"
          detail="On a computer, the Minerva browser extension gives dapps the wallet directly (EIP-6963). Or use WalletConnect here to approve desktop requests from your phone."
        />
      </View>
    </PageContainer>
  );
}
