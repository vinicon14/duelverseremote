/**
 * DuelVerse - Carteira única
 * DuelCoins, compra, itens, pedidos e histórico em um só lugar.
 * As páginas antigas continuam funcionando como redirecionamentos para esta tela.
 */
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Navbar } from "@/components/Navbar";
import { SEOHead } from "@/components/SEOHead";
import { useTranslation } from "react-i18next";
import DuelCoins from "./DuelCoins";
import BuyDuelCoins from "./BuyDuelCoins";
import MyItems from "./MyItems";
import MyOrders from "./MyOrders";
import TransferHistory from "./TransferHistory";

const TABS = [
  { value: "duelcoins", labelKey: "nav.duelcoins", fallback: "DuelCoins", Component: DuelCoins },
  { value: "buy", labelKey: "buyCoins.title", fallback: "Comprar", Component: BuyDuelCoins },
  { value: "items", labelKey: "nav.myItems", fallback: "Meus itens", Component: MyItems },
  { value: "orders", labelKey: "wallet.orders", fallback: "Pedidos", Component: MyOrders },
  { value: "history", labelKey: "wallet.history", fallback: "Histórico", Component: TransferHistory },
] as const;

export default function Wallet() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("tab") || "duelcoins";
  const active = TABS.some((tab) => tab.value === requested) ? requested : "duelcoins";

  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <SEOHead noindex title={t("wallet.title", "Carteira")} description={t("wallet.description", "Seus DuelCoins, itens e pedidos em um só lugar.")} />
      <main className="container mx-auto px-4 py-8 pt-24">
        <h1 className="text-3xl font-bold gradient-text mb-6">{t("wallet.title", "Carteira")}</h1>
        <Tabs
          value={active}
          onValueChange={(value) => {
            const next = new URLSearchParams(searchParams);
            next.set("tab", value);
            setSearchParams(next, { replace: true });
          }}
          className="space-y-6"
        >
          <TabsList className="w-full grid grid-cols-5">
            {TABS.map(({ value, labelKey, fallback }) => (
              <TabsTrigger key={value} value={value} className="text-xs sm:text-sm">
                {t(labelKey, fallback)}
              </TabsTrigger>
            ))}
          </TabsList>
          {TABS.map(({ value, Component }) => (
            <TabsContent key={value} value={value}>
              <Component embedded />
            </TabsContent>
          ))}
        </Tabs>
      </main>
    </div>
  );
}
