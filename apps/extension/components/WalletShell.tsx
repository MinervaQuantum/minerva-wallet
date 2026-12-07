import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ExternalLink, Settings, X } from "lucide-react";
import { UpdateNotice } from "./UpdateNotice";
import { WarningCard } from "./WarningCard";
import { AccountSwitcher, AccountSwitcherButton } from "./AccountSwitcher";
import { NetworkChip } from "./NetworkChip";
import { ConnectedSiteBar } from "./ConnectedSiteBar";
import { iconButtonClass } from "./Field";
import { MINERVA_HEAD_SRC } from "./brand";
import { explorerBase, openOptions } from "./format";
import { NATIVE_ASSET, type WalletView } from "./walletView";
import { useExtensionWallet } from "../lib/useExtensionWallet";
import { copyText } from "../lib/clipboard";
import { UnlockView } from "../screens/UnlockView";
import { HomeView } from "../screens/HomeView";
import { SendView } from "../screens/SendView";
import { ReceiveView } from "../screens/ReceiveView";
import { ActivityView } from "../screens/ActivityView";
import { TokensView } from "../screens/TokensView";
import { ManageAccountsView } from "../screens/ManageAccountsView";
import { CreateAccountView } from "../screens/CreateAccountView";
import { ImportAccountView } from "../screens/ImportAccountView";
import { SecurityView } from "../screens/SecurityView";
import { RecoveryView } from "../screens/RecoveryView";
import { BridgeView } from "../screens/BridgeView";
import { EarnView } from "../screens/EarnView";
import { SettingsView } from "../screens/SettingsView";

export type WalletLayout = "popup" | "tab";

/**
 * The wallet's state machine and router. It owns the navigation and every form value, so a
 * view can be left and re-entered without losing input; the views only render and call back.
 * `popup` fills the fixed 360 × 600 popup with a scrolling middle; `tab` flows in a page.
 */
export function WalletShell({ layout = "tab" }: { layout?: WalletLayout }) {
  const w = useExtensionWallet();
  const [view, setView] = useState<WalletView>("home");
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [asset, setAsset] = useState<string>(NATIVE_ASSET);
  const [kitText, setKitText] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState("");
  const [newKeyType, setNewKeyType] = useState<"mldsa65" | "hash-ladder">("mldsa65");
  const [importKit, setImportKit] = useState("");
  const [importPasscode, setImportPasscode] = useState("");
  const [tokenAddress, setTokenAddress] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const explorer = useMemo(() => explorerBase(w.snapshot?.chainId), [w.snapshot?.chainId]);
  const visibleTokens = useMemo(() => w.tokens.filter((t) => !t.hidden), [w.tokens]);
  const selectedToken = useMemo(
    () => (asset === NATIVE_ASSET ? null : w.tokens.find((t) => t.address.toLowerCase() === asset.toLowerCase()) ?? null),
    [asset, w.tokens],
  );

  // Leaving the unlocked state resets navigation so a relock never shows stale views.
  useEffect(() => {
    if (w.status !== "unlocked") {
      setView("home");
      setSwitcherOpen(false);
      setKitText(null);
    }
  }, [w.status]);

  // Switching accounts drops a kit preview from the previous account.
  useEffect(() => {
    setKitText(null);
  }, [w.activeAccount?.id]);

  const copy = async (text: string) => {
    if (!(await copyText(text))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const popup = layout === "popup";
  const frame = popup ? "relative h-full flex flex-col" : "relative flex flex-col min-h-[600px]";

  if (w.status === "loading") {
    return (
      <div className={`${frame} items-center justify-center gap-3`}>
        <img src={MINERVA_HEAD_SRC} alt="" className="w-14 h-14 rounded-[18px] animate-pulse" />
        <div className="text-sm text-mv-mist">Loading Minerva Wallet…</div>
      </div>
    );
  }

  if (w.status === "no-wallet" || w.status === "locked") {
    return (
      <div className={popup ? "h-full overflow-y-auto" : ""}>
        <UnlockView
          mode={w.status}
          busy={w.busy}
          accounts={w.accounts}
          error={w.error}
          onCreate={w.createWallet}
          onUnlock={w.unlock}
          onRestore={w.restore}
        />
      </div>
    );
  }

  const sendDisabled = w.busy || !recipient || !amount || (asset !== NATIVE_ASSET && !selectedToken);

  let body: ReactNode = null;
  switch (view) {
    case "home":
      body = (
        <HomeView
          w={w}
          visibleTokens={visibleTokens}
          explorer={explorer}
          copied={copied}
          onCopy={copy}
          onNavigate={setView}
        />
      );
      break;
    case "send":
      body = (
        <SendView
          w={w}
          visibleTokens={visibleTokens}
          selectedToken={selectedToken}
          asset={asset}
          setAsset={setAsset}
          recipient={recipient}
          setRecipient={setRecipient}
          amount={amount}
          setAmount={setAmount}
          sendDisabled={sendDisabled}
          onNavigate={setView}
        />
      );
      break;
    case "tokens":
      body = (
        <TokensView
          w={w}
          tokenAddress={tokenAddress}
          setTokenAddress={setTokenAddress}
          setNotice={setNotice}
          onNavigate={setView}
        />
      );
      break;
    case "accounts":
      body = <ManageAccountsView w={w} onNavigate={setView} />;
      break;
    case "add-account":
      body = (
        <CreateAccountView
          w={w}
          newLabel={newLabel}
          setNewLabel={setNewLabel}
          newKeyType={newKeyType}
          setNewKeyType={setNewKeyType}
          onNavigate={setView}
        />
      );
      break;
    case "import-account":
      body = (
        <ImportAccountView
          w={w}
          importKit={importKit}
          setImportKit={setImportKit}
          importPasscode={importPasscode}
          setImportPasscode={setImportPasscode}
          newLabel={newLabel}
          setNewLabel={setNewLabel}
          onNavigate={setView}
        />
      );
      break;
    case "receive":
      body = <ReceiveView w={w} copied={copied} onCopy={copy} onNavigate={setView} />;
      break;
    case "activity":
      body = <ActivityView w={w} explorer={explorer} onNavigate={setView} />;
      break;
    case "security":
      body = <SecurityView w={w} onNavigate={setView} />;
      break;
    case "recovery":
      body = (
        <RecoveryView
          w={w}
          kitText={kitText}
          setKitText={setKitText}
          copied={copied}
          onCopy={copy}
          onNavigate={setView}
        />
      );
      break;
    case "bridge":
      body = <BridgeView onNavigate={setView} />;
      break;
    case "earn":
      body = <EarnView w={w} onNavigate={setView} />;
      break;
    case "settings":
      body = <SettingsView w={w} layout={layout} onNavigate={setView} />;
      break;
  }

  return (
    <div className={frame}>
      {switcherOpen ? (
        <AccountSwitcher w={w} onClose={() => setSwitcherOpen(false)} onNavigate={setView} />
      ) : null}

      <header className="flex items-center gap-2 px-3 pt-3 pb-2 shrink-0">
        <AccountSwitcherButton
          account={w.activeAccount}
          fallbackLabel="Minerva Wallet"
          onClick={() => setSwitcherOpen(true)}
        />
        <NetworkChip
          chainId={w.chainId}
          networks={w.networks}
          disabled={w.busy}
          onChange={(chainId) => void w.switchNetwork(chainId)}
        />
        {popup ? (
          <button
            type="button"
            className={`${iconButtonClass} bg-mv-panel text-mv-bone`}
            title="Open in a full tab"
            aria-label="Open in a full tab"
            onClick={() => openOptions("wallet")}
          >
            <ExternalLink size={16} strokeWidth={2.2} />
          </button>
        ) : null}
        <button
          type="button"
          className={`${iconButtonClass} ${view === "settings" ? "bg-mv-accent !text-mv-accent-ink" : "bg-mv-panel text-mv-bone"}`}
          title="Settings"
          aria-label="Settings"
          aria-pressed={view === "settings"}
          onClick={() => setView(view === "settings" ? "home" : "settings")}
        >
          <Settings size={16} strokeWidth={2.2} />
        </button>
      </header>

      <main className={`px-3 pb-3 space-y-3 ${popup ? "flex-1 min-h-0 overflow-y-auto" : "flex-1"}`}>
        <UpdateNotice />
        {w.error ? <WarningCard severity="warning" title="Action failed" detail={w.error} /> : null}
        {notice ? (
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <WarningCard severity="info" title={notice} />
            </div>
            <button type="button" className={iconButtonClass} onClick={() => setNotice(null)} title="Dismiss" aria-label="Dismiss">
              <X size={14} />
            </button>
          </div>
        ) : null}
        {body}
      </main>

      {popup && view === "home" ? (
        <ConnectedSiteBar activeAccountId={w.activeAccount?.id} className="shrink-0 mx-3 mb-2.5 mt-1" />
      ) : null}
    </div>
  );
}
