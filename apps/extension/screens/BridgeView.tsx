import { ArrowRight, Repeat } from "lucide-react";
import { Badge } from "../components/Badge";
import { Card } from "../components/Card";
import { Row } from "../components/Row";
import { TokenLogo } from "../components/TokenLogo";
import { ViewHeader } from "../components/ViewHeader";
import type { WalletView } from "../components/walletView";

/** Bridge: not offered in the extension. No routes, fees, amounts or status are simulated. */
export function BridgeView({ onNavigate }: { onNavigate: (view: WalletView) => void }) {
  return (
    <div className="space-y-3">
      <ViewHeader title="Bridge" Icon={Repeat} onBack={() => onNavigate("home")} />
      <div className="flex items-center justify-center gap-4 rounded-[22px] bg-mv-panel py-5">
        <TokenLogo symbol="MRV" chain="minerva" size={44} ring="#1b1824" />
        <ArrowRight size={20} className="text-mv-mist" />
        <TokenLogo symbol="MRV" chain="robinhood" size={44} ring="#1b1824" />
      </div>
      <div className="flex justify-center">
        <Badge label="Coming soon" color="review" />
      </div>
      <div className="text-sm text-mv-mist text-center px-2">
        Bridging is not available in the extension yet. This wallet only shows what the chain can really do, so
        no routes, fees, amounts or status are shown.
      </div>
      <Card className="!py-0">
        <Row label="Bridge service" value="Not available" />
        <Row label="Routes and fees" value="None shown" last />
      </Card>
    </div>
  );
}
