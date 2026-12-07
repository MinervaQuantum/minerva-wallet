import "./style.css";
import { WalletShell } from "./components/WalletShell";

/** The popup is the compact standalone Minerva Wallet: it holds its own
 *  encrypted ML-DSA vault (chrome.storage.local), unlocks in memory only, and
 *  signs Minerva PQ transactions itself. Connected apps, device keys, auto-lock
 *  and developer mode open on the options page from Settings. */
export default function Popup() {
  return (
    <div className="w-[360px] h-[600px] overflow-hidden bg-mv-black text-mv-bone font-sans">
      <WalletShell layout="popup" />
    </div>
  );
}
