/**
 * DuelVerse - Itens Digitais
 * Catálogo completo de playmats e sleeves. Os itens que o usuário possui podem ser
 * equipados na Arena Digital; os demais ficam visíveis como catálogo.
 * Substitui a antiga seção "Semanais" da carteira.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Image as ImageIcon, Layers, Loader2, Package, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useArenaEquipment } from "@/hooks/useArenaEquipment";
import { isPlaymatItem, isSleeveItem } from "@/utils/digitalItems";

interface CatalogItem {
  id: string;
  name: string | null;
  description: string | null;
  image_url: string | null;
  category: string | null;
  metadata: Record<string, unknown> | null;
}

export default function DigitalItems({ embedded = false }: { embedded?: boolean } = {}) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { playmatId, sleeveId, setEquipment } = useArenaEquipment();
  const [items, setItems] = useState<CatalogItem[]>([]);
  /** product_id -> id da linha do inventário do usuário (só para itens possuídos) */
  const [owned, setOwned] = useState<Record<string, string>>({});
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const { data: products, error } = await supabase
        .from("marketplace_products")
        .select("id, name, description, image_url, category, metadata")
        .eq("category", "digital_item")
        .eq("is_active", true)
        .order("name", { ascending: true });

      if (!active) return;

      if (error) {
        toast({
          title: t("wallet.digitalItemsError", "Não foi possível carregar os itens digitais."),
          description: error.message,
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      setItems((products as CatalogItem[]) || []);

      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;

      if (!session) {
        setSignedIn(false);
        setLoading(false);
        return;
      }

      setSignedIn(true);
      const { data: rows } = await (supabase
        .from("user_inventory" as any)
        .select("id, product_id")
        .eq("user_id", session.user.id)
        .eq("is_used", false));

      if (!active) return;

      const map: Record<string, string> = {};
      ((rows as unknown as { id: string; product_id: string }[]) || []).forEach((row) => {
        map[row.product_id] = row.id;
      });
      setOwned(map);
      setLoading(false);
    };

    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleEquipment = (item: CatalogItem, kind: "playmat" | "sleeve") => {
    const inventoryId = owned[item.id];
    if (!inventoryId) return;

    const equipped = kind === "playmat" ? playmatId === inventoryId : sleeveId === inventoryId;

    if (equipped) {
      setEquipment(kind, null);
      toast({
        title: kind === "playmat"
          ? t("wallet.playmatRemoved", "Playmat removido")
          : t("wallet.sleeveRemoved", "Sleeve removida"),
      });
      return;
    }

    if (!item.image_url) {
      toast({
        title: t("wallet.digitalItemsNoImage", "Este item ainda não tem imagem para a arena."),
        variant: "destructive",
      });
      return;
    }

    setEquipment(kind, { id: inventoryId, url: item.image_url });
    toast({
      title: kind === "playmat"
        ? t("wallet.playmatEquipped", "Playmat equipado!")
        : t("wallet.sleeveEquipped", "Sleeve equipada!"),
      description: item.name || undefined,
    });
  };

  if (loading) {
    return (
      <div className={`flex justify-center ${embedded ? "py-12" : "py-24"}`}>
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="bg-card border-border">
        <CardContent className="p-6 text-center space-y-3">
          <Package className="h-8 w-8 text-muted-foreground/50 mx-auto" />
          <p className="font-semibold">{t("wallet.digitalItemsEmpty", "Nenhum item digital ainda")}</p>
          <p className="text-sm text-muted-foreground">
            {t(
              "wallet.digitalItemsEmptyDesc",
              "Playmats e sleeves que você possui aparecem aqui para equipar na Arena Digital.",
            )}
          </p>
          <Button variant="outline" onClick={() => navigate("/go-pro")}>
            {t("wallet.goPro", "Ver DuelVerse Pro")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const playmat = isPlaymatItem(item);
        const kind: "playmat" | "sleeve" = playmat ? "playmat" : "sleeve";
        const inventoryId = owned[item.id];
        const equipped = !!inventoryId && (kind === "playmat" ? playmatId === inventoryId : sleeveId === inventoryId);

        return (
          <Card
            key={item.id}
            className={`bg-card border-border transition-all duration-300 ${
              equipped ? "ring-2 ring-primary border-primary" : "hover:border-primary/30"
            }`}
          >
            <CardContent className="p-4 flex gap-4">
              <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted shrink-0">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name || ""} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {playmat ? (
                      <ImageIcon className="h-8 w-8 text-muted-foreground/50" />
                    ) : (
                      <Layers className="h-8 w-8 text-muted-foreground/50" />
                    )}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{item.name || t("wallet.unknownItem", "Item")}</h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  <Badge className="text-xs bg-primary/20 text-primary border-0">
                    {playmat ? t("wallet.playmat", "Playmat") : t("wallet.sleeve", "Sleeve")}
                  </Badge>
                  {!inventoryId && (
                    <Badge variant="outline" className="text-xs">
                      {t("wallet.notOwned", "Não possui")}
                    </Badge>
                  )}
                </div>

                {inventoryId ? (
                  <Button
                    size="sm"
                    variant={equipped ? "outline" : "default"}
                    className="mt-3 w-full"
                    onClick={() => toggleEquipment(item, kind)}
                  >
                    {equipped ? t("wallet.unequip", "Desequipar") : t("wallet.equip", "Equipar")}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 w-full"
                    onClick={() => navigate("/auth")}
                  >
                    {signedIn
                      ? t("wallet.notOwned", "Não possui")
                      : t("wallet.signInToEquip", "Entre para equipar")}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
