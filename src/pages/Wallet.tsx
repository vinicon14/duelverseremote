/**
 * DuelVerse - Carteira única
 * DuelCoins, compra, itens, pedidos e histórico em um só lugar.
 * As páginas antigas continuam funcionando como redirecionamentos para esta tela.
 */
import { useNavigate, useSearchParams } from "react-router-dom";
import { Coins, Package, ShoppingBag, History, PlusCircle, Sparkles } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { SEOHead } from "@/components/SEOHead";
import { useTranslation } from "react-i18next";
import DuelCoins from "./DuelCoins";
import BuyDuelCoins from "./BuyDuelCoins";
import MyItems from "./MyItems";
import MyOrders from "./MyOrders";
import TransferHistory from "./TransferHistory";
import DigitalItems from "./DigitalItems";

export const WALLET_TABS = [
  { value: "duelcoins", labelKey: "nav.duelcoins", fallback: "DuelCoins", icon: Coins, Component: DuelCoins },
  { value: "buy", labelKey: "buyCoins.title", fallback: "Comprar", icon: PlusCircle, Component: BuyDuelCoins },
  { value: "items", labelKey: "nav.myItems", fallback: "Meus itens", icon: ShoppingBag, Component: MyItems },
  { value: "orders", labelKey: "wallet.orders", fallback: "Pedidos", icon: Package, Component: MyOrders },
  { value: "digital", labelKey: "wallet.digitalItems", fallback: "Itens Digitais", icon: Sparkles, Component: DigitalItems },
] as const;

/** Abas que saíram da lista visível, mas continuam acessíveis por URL para não quebrar links antigos. */
export const LEGACY_WALLET_TABS = [
  { value: "history", labelKey: "wallet.history", fallback: "Histórico", icon: History, Component: TransferHistory },
] as const;

export const ALL_WALLET_TABS = [...WALLET_TABS, ...LEGACY_WALLET_TABS] as const;

export type WalletTabValue = (typeof ALL_WALLET_TABS)[number]["value"];

export function isWalletTab(value: string | null): value is WalletTabValue {
  return !!value && ALL_WALLET_TABS.some((tab) => tab.value === value);
}

export default function Wallet() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("tab");
  const active: WalletTabValue = isWalletTab(requested) ? requested : "duelcoins";

  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      <SEOHead noindex title={t("wallet.title", "Carteira")} description={t("wallet.description", "Seus DuelCoins, itens e pedidos em um só lugar.")} />
      <main className="container mx-auto px-4 py-8 pt-24">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold gradient-text mb-1">{t("wallet.title", "Carteira")}</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              {t("wallet.subtitle", "Use DuelCoins no Pro e em torneios; consulte itens, pedidos e histórico.")}
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate("/go-pro")} className="w-full md:w-auto">
            <PlusCircle className="mr-2 h-4 w-4" />
            Ver Duelverse Pro
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 mb-6">
          {WALLET_TABS.map(({ value, labelKey, fallback, icon: Icon }) => (
            <Card key={value} className={`card-mystic cursor-pointer transition-colors ${active === value ? "border-primary/40 bg-primary/5" : "hover:border-primary/20"}`} onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.set("tab", value);
              setSearchParams(next, { replace: true });
            }}>
              <CardContent className="p-3 flex items-center gap-2">
                <Icon className={`h-4 w-4 ${active === value ? "text-primary" : "text-muted-foreground"}`} />
                <span className="text-xs sm:text-sm font-medium truncate">{t(labelKey, fallback)}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs
          value={active}
          onValueChange={(value) => {
            const next = new URLSearchParams(searchParams);
            next.set("tab", value);
            setSearchParams(next, { replace: true });
          }}
          className="space-y-6"
        >
          <TabsList className="w-full grid grid-cols-2 sm:grid-cols-5 h-auto">
            {WALLET_TABS.map(({ value, labelKey, fallback }) => (
              <TabsTrigger key={value} value={value} className="text-xs sm:text-sm">
                {t(labelKey, fallback)}
              </TabsTrigger>
            ))}
          </TabsList>
          {ALL_WALLET_TABS.map(({ value, Component }) => (
            <TabsContent key={value} value={value}>
              <Component embedded />
            </TabsContent>
          ))}
        </Tabs>
      </main>
    </div>
  );
}
