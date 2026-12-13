import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Shield, Sword } from "lucide-react";
import type { FieldZoneType, GameCard } from "./DuelFieldBoard";

interface SmartPlacementModalProps {
  open: boolean;
  card: GameCard | null;
  zone: FieldZoneType | null;
  source: "hand" | "extraDeck" | "graveyard" | "banished" | null;
  onClose: () => void;
  onPlace: (faceDown: boolean, position: "attack" | "defense") => void;
}

export function SmartPlacementModal({ open, card, zone, source, onClose, onPlace }: SmartPlacementModalProps) {
  if (!card || !zone) return null;
  const type = card.type.toLowerCase();
  const isMonster = type.includes("monster") && !type.includes("spell") && !type.includes("trap");
  const isLink = type.includes("link");
  const isPendulumScale = type.includes("pendulum") && (zone === "spell1" || zone === "spell5");

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-xs p-4">
        <DialogHeader>
          <DialogTitle className="text-sm">{isPendulumScale ? "Ativar Escala Pêndulo" : "Escolha como colocar"}</DialogTitle>
          <DialogDescription className="truncate">{card.name}</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3">
          <img src={card.card_images?.[0]?.image_url_small} alt="" className="h-20 w-auto rounded-md" />
          <div className="grid flex-1 gap-2">
            {isMonster && !isPendulumScale ? (
              <>
                <Button size="sm" onClick={() => onPlace(false, "attack")} className="justify-start gap-2">
                  <Sword className="h-4 w-4" /> Posição de Ataque
                </Button>
                {!isLink && (
                  <Button size="sm" variant="secondary" onClick={() => onPlace(source === "hand", "defense")} className="justify-start gap-2">
                    {source === "hand" ? <EyeOff className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
                    {source === "hand" ? "Defesa virada para baixo" : "Posição de Defesa"}
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button size="sm" onClick={() => onPlace(false, "attack")} className="justify-start gap-2">
                  <Eye className="h-4 w-4" /> {isPendulumScale ? "Ativar como Escala" : "Ativar / Virada para cima"}
                </Button>
                {!isPendulumScale && (
                  <Button size="sm" variant="secondary" onClick={() => onPlace(true, "attack")} className="justify-start gap-2">
                    <EyeOff className="h-4 w-4" /> Baixar / Set
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
