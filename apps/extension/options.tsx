import "./style.css";
import { useEffect, useState } from "react";
import { Wallet, AppWindow, Code2, Smartphone, Settings as SettingsIcon, type LucideIcon } from "lucide-react";
import { WalletShell } from "./components/WalletShell";
import { MINERVA_HEAD_SRC } from "./components/brand";
import { ConnectedApps } from "./options/ConnectedApps";
import { DeveloperMode } from "./options/DeveloperMode";
import { DeviceKey } from "./options/DeviceKey";
import { Settings } from "./options/Settings";

type Page = "wallet" | "connected-apps" | "device-key" | "settings" | "developer-mode";

const NAV: { page: Page; label: string; Icon: LucideIcon }[] = [
  { page: "wallet", label: "Wallet", Icon: Wallet },
  { page: "connected-apps", label: "Connected apps", Icon: AppWindow },
  { page: "device-key", label: "Device key", Icon: Smartphone },
  { page: "settings", label: "Settings", Icon: SettingsIcon },
  { page: "developer-mode", label: "Developer Mode", Icon: Code2 },
];

function readPage(): Page {
  if (typeof window === "undefined") return "wallet";
  const p = new URLSearchParams(window.location.search).get("page");
  if (p === "developer-mode" || p === "connected-apps" || p === "device-key" || p === "settings" || p === "wallet") return p;
  return "wallet";
}

export default function Options() {
  const [page, setPage] = useState<Page>(readPage);

  useEffect(() => {
    const handle = () => setPage(readPage());
    window.addEventListener("popstate", handle);
    return () => window.removeEventListener("popstate", handle);
  }, []);

  const navigate = (next: Page) => {
    const url = new URL(window.location.href);
    url.searchParams.set("page", next);
    window.history.pushState({}, "", url);
    setPage(next);
  };

  return (
    <div className="min-h-screen bg-mv-black text-mv-bone font-sans flex">
      <aside className="w-60 p-4 space-y-1 sticky top-0 self-start">
        <div className="flex items-center gap-2.5 px-2 py-3">
          <img src={MINERVA_HEAD_SRC} alt="" className="w-9 h-9 rounded-[12px]" />
          <span className="font-display text-xl font-bold">Minerva</span>
        </div>
        {NAV.map(({ page: p, label, Icon }) => {
          const active = page === p;
          return (
            <button
              key={p}
              onClick={() => navigate(p)}
              aria-current={active ? "page" : undefined}
              className={`w-full flex items-center gap-2.5 px-3 min-h-[44px] rounded-[14px] text-sm font-bold transition-colors ${
                active ? "bg-mv-accent text-mv-accent-ink" : "text-mv-mist hover:bg-mv-panel hover:text-mv-bone"
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          );
        })}
      </aside>

      <main className="flex-1 max-w-3xl p-8">
        {page === "wallet" ? (
          <div className="max-w-[420px] rounded-[28px] bg-mv-black overflow-hidden">
            <WalletShell layout="tab" />
          </div>
        ) : null}
        {page === "connected-apps" ? <ConnectedApps /> : null}
        {page === "device-key" ? <DeviceKey /> : null}
        {page === "settings" ? <Settings /> : null}
        {page === "developer-mode" ? <DeveloperMode /> : null}
      </main>
    </div>
  );
}
