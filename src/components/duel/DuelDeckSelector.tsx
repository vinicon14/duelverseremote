import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Layers, Loader2, Plus } from "lucide-react";

interface SavedDeckChoice {
  id: string;
  name: string;
  description?: string | null;
  main_deck: any[];
  extra_deck: any[];
  side_deck: any[];
  tokens_deck: any[];
}

interface DuelDeckSelectorProps {
  open: boolean;
  decks: SavedDeckChoice[];
  loading: boolean;
  onConfirm: (deck: SavedDeckChoice) => void;
  onLeave: () => void;
}

export function DuelDeckSelector({ open, decks, loading, onConfirm, onLeave }: DuelDeckSelectorProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    if (!selectedId && decks.length) setSelectedId(decks[0].id);
  }, [decks, selectedId]);
  const selected = decks.find(deck => deck.id === selectedId);

  return (
    <Dialog open={open}>
      <DialogContent className="max-w-md" onEscapeKeyDown={event => event.preventDefault()} onPointerDownOutside={event => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Escolha seu deck para o duelo</DialogTitle>
          <DialogDescription>O Main, Extra e Side Deck serão posicionados e o Main Deck será embaralhado.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : decks.length === 0 ? (
          <div className="space-y-4 text-center">
            <Layers className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Você ainda não tem um deck salvo neste formato.</p>
            <Button asChild className="w-full"><Link to="/deck-builder"><Plus className="mr-2 h-4 w-4" />Criar meu deck</Link></Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {decks.map(deck => (
                <Card key={deck.id} className={selectedId === deck.id ? "border-primary bg-primary/10" : "cursor-pointer hover:border-primary/50"} onClick={() => setSelectedId(deck.id)}>
                  <CardContent className="p-3">
                    <p className="font-medium">{deck.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {deck.main_deck.reduce((sum, card) => sum + (card.quantity || 1), 0)} Main · {deck.extra_deck.reduce((sum, card) => sum + (card.quantity || 1), 0)} Extra · {deck.side_deck.reduce((sum, card) => sum + (card.quantity || 1), 0)} Side
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <Button className="w-full" disabled={!selected} onClick={() => selected && onConfirm(selected)}>Confirmar e abrir a Arena</Button>
          </div>
        )}
        <Button variant="ghost" className="w-full" onClick={onLeave}>Sair da sala</Button>
      </DialogContent>
    </Dialog>
  );
}
