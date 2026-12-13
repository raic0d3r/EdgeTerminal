import { AppShell } from "@/components/AppShell";
import { MarketStrip } from "@/components/MarketStrip";
import { Terminal } from "@/components/Terminal";
import { requireUser } from "@/lib/auth";
import { getEntitlements } from "@/lib/features";
import { getSetting, SETTING_TELEGRAM } from "@/lib/settings";
import { listPineScripts, listWatchlist } from "@/lib/store";
import { SYMBOLS, TIMEFRAMES } from "@/lib/symbols";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();
  const entitlements = getEntitlements(user);
  const watchlist = listWatchlist(user.id);
  const pineScripts = listPineScripts(user.id);
  // Gold is the default chart market until the trader picks another one. A saved
  // chart state still restores its own last symbol for a returning user.
  const initialSymbol = "XAUUSD";
  const telegramUrl = getSetting(SETTING_TELEGRAM);
  const proTimeframes = entitlements.features["chart.timeframes.pro"]?.allowed ?? false;
  const timeframeChips = TIMEFRAMES.map((tf) => ({
    id: tf.id,
    label: tf.label,
    locked: tf.pro && !proTimeframes,
  }));

  return (
    <AppShell
      user={user}
      active="dashboard"
      title="Market terminal"
      subtitle="Chart first, then the analysis. Data comes from your cTrader Open API account."
      strip={<MarketStrip symbols={SYMBOLS} telegramUrl={telegramUrl} timeframes={timeframeChips} />}
    >
      <Terminal
        symbols={SYMBOLS}
        initialSymbol={initialSymbol}
        initialWatchlist={watchlist}
        initialScripts={pineScripts}
        entitlements={entitlements}
      />
    </AppShell>
  );
}
