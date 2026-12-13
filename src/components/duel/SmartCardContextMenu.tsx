import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Eye, Flame, Ban, Hand, ArrowUp, ArrowDown, Plus, Minus, BookOpen } from "lucide-react";
import type { GameCard } from "./DuelFieldBoard";

export type SmartCardAction = "details" | "reveal" | "graveyard" | "banish" | "banishDown" | "hand" | "topDeck" | "bottomDeck" | "addCounter" | "removeCounter" | "invoke" | "fieldActions";

interface SmartCardContextMenuProps {
  card: GameCard;
  source: "hand" | "field" | "pile";
  x: number;
  y: number;
  onAction: (action: SmartCardAction) => void;
  onClose: () => void;
  inline?: boolean;
}

export function SmartCardContextMenu({ card, source, x, y, onAction, onClose, inline = false }: SmartCardContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) onClose();
    };
    const escape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [onClose]);

  const action = (value: SmartCardAction, label: string, icon: React.ReactNode) => (
    <Button key={value} variant="ghost" size="sm" className="h-8 w-full justify-start gap-2 text-xs" onClick={() => onAction(value)}>
      {icon}{label}
    </Button>
  );

  return (
    <div
      ref={ref}
      role="menu"
      aria-label={`Ações de ${card.name}`}
      className={`${inline ? 'relative w-full max-h-64' : 'fixed z-[100] w-56 max-h-[calc(100dvh-1rem)]'} overflow-y-auto rounded-lg border border-border bg-card p-1.5 shadow-xl`}
      style={inline ? undefined : { left: Math.max(8, Math.min(x, window.innerWidth - 240)), top: Math.max(8, Math.min(y, window.innerHeight - 360)) }}
    >
      <p className="truncate px-2 py-1 text-xs font-semibold">{card.name}</p>
      {action("details", "Ver detalhes", <BookOpen className="h-3.5 w-3.5" />)}
      {source === "field" && action("fieldActions", "Posição, revelar e matérias", <Eye className="h-3.5 w-3.5" />)}
      {source === "pile" && action("invoke", "Invocar na primeira zona livre", <Plus className="h-3.5 w-3.5" />)}
      {source === "hand" && action("reveal", "Revelar somente esta carta", <Eye className="h-3.5 w-3.5" />)}
      {action("graveyard", "Enviar ao Cemitério", <Flame className="h-3.5 w-3.5" />)}
      {action("banish", "Banir virada para cima", <Ban className="h-3.5 w-3.5" />)}
      {action("banishDown", "Banir virada para baixo", <Eye className="h-3.5 w-3.5" />)}
      {source !== "hand" && action("hand", "Retornar à Mão", <Hand className="h-3.5 w-3.5" />)}
      {action("topDeck", "Retornar ao Topo do Deck", <ArrowUp className="h-3.5 w-3.5" />)}
      {action("bottomDeck", "Retornar ao Fundo do Deck", <ArrowDown className="h-3.5 w-3.5" />)}
      {source === "field" && action("addCounter", "Adicionar marcador", <Plus className="h-3.5 w-3.5" />)}
      {source === "field" && action("removeCounter", "Remover marcador", <Minus className="h-3.5 w-3.5" />)}
    </div>
  );
}
