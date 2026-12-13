/**
 * DuelVerse - Construtor de Deck
 * Desenvolvido por Vinícius
 * 
 * Interface para criar, editar e salvar baralhos de Yu-Gi-Oh!.
 * Inclui busca de cartas, reconhecimento de cartas e gerenciamento de decks.
 */
import { useState, useCallback, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { CardSearchPanel } from '@/components/deckbuilder/CardSearchPanel';
import { DeckPanel, DeckCard } from '@/components/deckbuilder/DeckPanel';
import { CardDetailModal } from '@/components/deckbuilder/CardDetailModal';
import { SaveDeckModal } from '@/components/deckbuilder/SaveDeckModal';
import { LoadDeckModal } from '@/components/deckbuilder/LoadDeckModal';
import { CardRecognitionModal } from '@/components/deckbuilder/CardRecognitionModal';
import { YugiohCard, Language } from '@/hooks/useYugiohCards';
import { useSavedDecks } from '@/hooks/useSavedDecks';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Layers, Search, Globe, Save, FolderOpen, Wand2 } from 'lucide-react';
import { getMaxCopiesAdvanced, getAdvancedBanStatus, getBanStatusLabel } from '@/utils/banlist';

import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '@/components/ui/resizable';

const EXTRA_DECK_TYPES = ['Fusion', 'Synchro', 'XYZ', 'Link'];

const isExtraDeckCard = (card: YugiohCard): boolean => {
  return EXTRA_DECK_TYPES.some((type) => card.type.includes(type));
};

const isTokenCard = (card: YugiohCard): boolean => {
  const name = card.name.toLowerCase();
  const type = card.type.toLowerCase();
  return type.includes('token') || name.includes('token') || name.includes('ficha') || name.includes('gelatina') || type.includes('skill');
};

const DeckBuilder = () => {
  const [language, setLanguage] = useState<Language>('en');
  const [mainDeck, setMainDeck] = useState<DeckCard[]>([]);
  const [extraDeck, setExtraDeck] = useState<DeckCard[]>([]);
  const [sideDeck, setSideDeck] = useState<DeckCard[]>([]);
  const [tokensDeck, setTokensDeck] = useState<DeckCard[]>([]);
  const [selectedCard, setSelectedCard] = useState<YugiohCard | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'search' | 'deck'>('search');
  
  // Modal states
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [recognitionModalOpen, setRecognitionModalOpen] = useState(false);
  const [currentDeckId, setCurrentDeckId] = useState<string | null>(null);
  
  // Saved decks hook
  const { savedDecks, isLoading: isSavingLoading, isLoggedIn, saveDeck, deleteDeck, loadDeck } = useSavedDecks();

  // Salvar deck atual no localStorage para carregar em duelos
  useEffect(() => {
    const deckData = {
      main: mainDeck,
      extra: extraDeck,
      tokens: tokensDeck,
      side: sideDeck,
      lastSaved: new Date().toISOString(),
    };
    localStorage.setItem('currentDeckForDuel', JSON.stringify(deckData));
  }, [mainDeck, extraDeck, sideDeck, tokensDeck]);

  const labels = {
    en: {
      title: 'Deck Builder',
      search: 'Search',
      deck: 'Deck',
      save: 'Save',
      load: 'Load',
      cardAdded: 'Card added to deck',
      cardRemoved: 'Card removed from deck',
      deckCleared: 'Deck cleared',
      maxCopies: 'Maximum 3 copies per card',
      deckFull: 'Deck is full',
      extraFull: 'Extra deck and tokens are full (max 20)',
      deckExported: 'Deck exported',
      invalidDeck: 'Invalid deck file',
      deckImported: 'Deck imported successfully',
    },
    pt: {
      title: 'Deck Builder',
      search: 'Buscar',
      deck: 'Deck',
      save: 'Salvar',
      load: 'Carregar',
      cardAdded: 'Carta adicionada ao deck',
      cardRemoved: 'Carta removida do deck',
      deckCleared: 'Deck limpo',
      maxCopies: 'Máximo de 3 cópias por carta',
      deckFull: 'Deck está cheio',
      extraFull: 'Extra deck e fichas estão cheios (máx 20)',
      deckExported: 'Deck exportado',
      invalidDeck: 'Arquivo de deck inválido',
      deckImported: 'Deck importado com sucesso',
    },
  };

  const t = labels[language];

  const getCardCount = (cardId: number): number => {
    const mainCount = mainDeck.find((c) => c.id === cardId)?.quantity || 0;
    const extraCount = extraDeck.find((c) => c.id === cardId)?.quantity || 0;
    const sideCount = sideDeck.find((c) => c.id === cardId)?.quantity || 0;
    return mainCount + extraCount + sideCount;
  };

  const getTotalCount = (deck: DeckCard[]): number => {
    return deck.reduce((acc, c) => acc + c.quantity, 0);
  };

  const handleCardClick = (card: YugiohCard) => {
    setSelectedCard(card);
    setModalOpen(true);
  };

  const handleAddToDeck = useCallback(
    (card: YugiohCard, deckType: 'main' | 'extra' | 'side' | 'tokens') => {
      // Tokens don't count towards banlist limits
      if (deckType !== 'tokens') {
        const totalCopies = getCardCount(card.id);
        const maxCopies = getMaxCopiesAdvanced(card);
        if (totalCopies >= maxCopies) {
          const status = getAdvancedBanStatus(card);
          toast.error(
            language === 'pt'
              ? `Carta ${getBanStatusLabel(status, 'pt')} — máximo ${maxCopies} cópia(s) permitida(s)`
              : `${getBanStatusLabel(status, 'en')} card — max ${maxCopies} copy(ies) allowed`
          );
          return;
        }
      }


      // Extra + Tokens combined cannot exceed 20
      if (deckType === 'extra') {
        const combinedTotal = getTotalCount(extraDeck) + getTotalCount(tokensDeck);
        if (combinedTotal >= 20) {
          toast.error(t.extraFull);
          return;
        }
      }

      // Tokens cannot exceed 5 and combined with extra cannot exceed 20
      if (deckType === 'tokens') {
        if (getTotalCount(tokensDeck) >= 5) {
          toast.error('Máximo de 5 fichas permitidas');
          return;
        }
        const combinedTotal = getTotalCount(extraDeck) + getTotalCount(tokensDeck);
        if (combinedTotal >= 20) {
          toast.error('Extra deck e fichas não podem ultrapassar 20 cartas');
          return;
        }
      }

      const updateDeck = (
        deck: DeckCard[],
        setDeck: React.Dispatch<React.SetStateAction<DeckCard[]>>,
        maxCards: number
      ) => {
        const total = getTotalCount(deck);
        if (total >= maxCards) {
          toast.error(t.deckFull);
          return;
        }

        const existing = deck.find((c) => c.id === card.id);
        if (existing) {
          setDeck(
            deck.map((c) =>
              c.id === card.id ? { ...c, quantity: c.quantity + 1 } : c
            )
          );
        } else {
          setDeck([...deck, { ...card, quantity: 1 }]);
        }
        toast.success(t.cardAdded);
      };

      if (deckType === 'main') {
        updateDeck(mainDeck, setMainDeck, 60);
      } else if (deckType === 'extra') {
        updateDeck(extraDeck, setExtraDeck, 20); // Use 20 as max since tokens are separate
      } else if (deckType === 'tokens') {
        updateDeck(tokensDeck, setTokensDeck, 5);
      } else {
        updateDeck(sideDeck, setSideDeck, 15);
      }
    },
    [mainDeck, extraDeck, sideDeck, tokensDeck, t]
  );

  const handleRemoveQuantity = (cardId: number, deckType: 'main' | 'extra' | 'side' | 'tokens') => {
    const setDeck =
      deckType === 'main' ? setMainDeck : 
      deckType === 'extra' ? setExtraDeck : 
      deckType === 'tokens' ? setTokensDeck :
      setSideDeck;
    
    setDeck((prev) => prev.filter((c) => c.id !== cardId));
    toast.success(t.cardRemoved);
  };

  const handleAddQuantity = (cardId: number, deckType: 'main' | 'extra' | 'side' | 'tokens') => {
    // Tokens don't count towards banlist limits
    if (deckType !== 'tokens') {
      const cardRef =
        mainDeck.find((c) => c.id === cardId) ||
        extraDeck.find((c) => c.id === cardId) ||
        sideDeck.find((c) => c.id === cardId);
      const totalCopies = getCardCount(cardId);
      const maxCopies = getMaxCopiesAdvanced(cardRef);
      if (totalCopies >= maxCopies) {
        const status = getAdvancedBanStatus(cardRef);
        toast.error(
          language === 'pt'
            ? `Carta ${getBanStatusLabel(status, 'pt')} — máximo ${maxCopies} cópia(s) permitida(s)`
            : `${getBanStatusLabel(status, 'en')} card — max ${maxCopies} copy(ies) allowed`
        );
        return;
      }
    }


    // Extra + Tokens combined cannot exceed 20
    if (deckType === 'extra') {
      const combinedTotal = getTotalCount(extraDeck) + getTotalCount(tokensDeck);
      if (combinedTotal >= 20) {
        toast.error(t.extraFull);
        return;
      }
    }

    // Tokens combined with extra cannot exceed 20
    if (deckType === 'tokens') {
      const combinedTotal = getTotalCount(extraDeck) + getTotalCount(tokensDeck);
      if (combinedTotal >= 20) {
        toast.error('Extra deck e fichas não podem ultrapassar 20 cartas');
        return;
      }
    }

    const setDeck =
      deckType === 'main' ? setMainDeck : 
      deckType === 'extra' ? setExtraDeck : 
      deckType === 'tokens' ? setTokensDeck :
      setSideDeck;
    const deck = 
      deckType === 'main' ? mainDeck : 
      deckType === 'extra' ? extraDeck : 
      deckType === 'tokens' ? tokensDeck :
      sideDeck;
    const maxCards = deckType === 'main' ? 60 : deckType === 'extra' ? 20 : deckType === 'tokens' ? 5 : 15;

    if (getTotalCount(deck) >= maxCards) {
      toast.error(t.deckFull);
      return;
    }

    setDeck((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, quantity: c.quantity + 1 } : c))
    );
  };

  const handleRemoveCard = (cardId: number, deckType: 'main' | 'extra' | 'side' | 'tokens') => {
    const setDeck =
      deckType === 'main' ? setMainDeck : 
      deckType === 'extra' ? setExtraDeck : 
      deckType === 'tokens' ? setTokensDeck :
      setSideDeck;

    setDeck((prev) =>
      prev
        .map((c) => (c.id === cardId ? { ...c, quantity: c.quantity - 1 } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleClearDeck = () => {
    setMainDeck([]);
    setExtraDeck([]);
    setSideDeck([]);
    setTokensDeck([]);
    setCurrentDeckId(null);
    toast.success(t.deckCleared);
  };

  const handleExportDeck = () => {
    const ydk = generateYDK();
    
    const blob = new Blob([ydk], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'deck.ydk';
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t.deckExported);
  };

  const generateYDK = (): string => {
    let ydk = '#created by DuelVerse Deck Builder\n#main\n';
    mainDeck.forEach((card) => {
      for (let i = 0; i < card.quantity; i++) {
        ydk += `${card.id}\n`;
      }
    });
    ydk += '#extra\n';
    extraDeck.forEach((card) => {
      for (let i = 0; i < card.quantity; i++) {
        ydk += `${card.id}\n`;
      }
    });
    ydk += '!side\n';
    sideDeck.forEach((card) => {
      for (let i = 0; i < card.quantity; i++) {
        ydk += `${card.id}\n`;
      }
    });
    return ydk;
  };

  const handleImportDeck = () => {
    const input = document.createElement('input');
    input.type = 'file';
    // Aceita YDK (DuelingBook/YGOPro/Omega), TXT e JSON (DuelingBook export)
    input.accept = '.ydk,.txt,.json,text/plain,application/json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const text = await file.text();
      const name = file.name.toLowerCase();

      // DuelingBook JSON export: { main: [{serial_number}], side: [...], ... }
      if (name.endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
        try {
          const json = JSON.parse(text);
          const toIds = (arr: any[]): number[] =>
            (arr || [])
              .map((c) => {
                if (typeof c === 'number') return c;
                if (typeof c === 'string') return parseInt(c, 10);
                return parseInt(c?.serial_number ?? c?.passcode ?? c?.id ?? c?.konami_id ?? '0', 10);
              })
              .filter((n) => !isNaN(n) && n > 0);

          const main = toIds(json.main ?? json.mainDeck ?? json.deck ?? []);
          const extra = toIds(json.extra ?? json.extraDeck ?? []);
          const side = toIds(json.side ?? json.sideDeck ?? []);

          if (main.length + extra.length + side.length > 0) {
            let ydk = '#main\n' + main.join('\n') + '\n#extra\n' + extra.join('\n') + '\n!side\n' + side.join('\n');
            await importYDK(ydk);
            return;
          }
        } catch {
          // fall through to YDK parser
        }
      }

      await importYDK(text);
    };
    input.click();
  };

  const importYDK = async (content: string) => {
    const lines = content.split(/\r?\n/);
    let currentSection = '';
    const mainIds: number[] = [];
    const extraIds: number[] = [];
    const sideIds: number[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('#main')) {
        currentSection = 'main';
      } else if (trimmed.startsWith('#extra')) {
        currentSection = 'extra';
      } else if (trimmed.startsWith('!side')) {
        currentSection = 'side';
      } else if (trimmed && !trimmed.startsWith('#') && !trimmed.startsWith('!')) {
        const id = parseInt(trimmed, 10);
        if (!isNaN(id) && id > 0) {
          if (currentSection === 'main') mainIds.push(id);
          else if (currentSection === 'extra') extraIds.push(id);
          else if (currentSection === 'side') sideIds.push(id);
        }
      }
    }

    const allIds = [...new Set([...mainIds, ...extraIds, ...sideIds])];

    if (allIds.length === 0) {
      toast.error(t.invalidDeck);
      return;
    }

    try {
      const cardsMap = new Map<number, YugiohCard>();
      // Chunk requests to avoid URL length limits and language=en (API 400s on en)
      const chunkSize = 50;
      const langParam = language === 'pt' ? '&language=pt' : '';
      for (let i = 0; i < allIds.length; i += chunkSize) {
        const chunk = allIds.slice(i, i + chunkSize);
        try {
          const res = await fetch(
            `https://db.ygoprodeck.com/api/v7/cardinfo.php?id=${chunk.join(',')}${langParam}`
          );
          if (!res.ok) continue;
          const data = await res.json();
          data.data?.forEach((card: YugiohCard) => cardsMap.set(card.id, card));
        } catch (err) {
          console.warn('Chunk fetch failed', err);
        }
      }

      // Fallback: for any missing IDs, try English
      const missing = allIds.filter((id) => !cardsMap.has(id));
      if (missing.length > 0 && langParam) {
        for (let i = 0; i < missing.length; i += chunkSize) {
          const chunk = missing.slice(i, i + chunkSize);
          try {
            const res = await fetch(
              `https://db.ygoprodeck.com/api/v7/cardinfo.php?id=${chunk.join(',')}`
            );
            if (!res.ok) continue;
            const data = await res.json();
            data.data?.forEach((card: YugiohCard) => cardsMap.set(card.id, card));
          } catch (err) {
            console.warn('Fallback chunk failed', err);
          }
        }
      }

      if (cardsMap.size === 0) {
        toast.error(t.invalidDeck);
        return;
      }

      const buildDeck = (ids: number[]): DeckCard[] => {
        const countMap = new Map<number, number>();
        ids.forEach((id) => countMap.set(id, (countMap.get(id) || 0) + 1));

        return Array.from(countMap.entries())
          .map(([id, quantity]) => {
            const card = cardsMap.get(id);
            if (!card) return null;
            const max = getMaxCopiesAdvanced(card);
            const cap = max > 0 ? max : 3;
            return { ...card, quantity: Math.min(quantity, cap) };
          })
          .filter(Boolean) as DeckCard[];
      };

      const newMain = buildDeck(mainIds);
      const newExtra = buildDeck(extraIds);
      const newSide = buildDeck(sideIds);

      setMainDeck(newMain);
      setExtraDeck(newExtra);
      setSideDeck(newSide);
      setTokensDeck([]);
      setCurrentDeckId(null);

      const total = newMain.reduce((a, c) => a + c.quantity, 0)
        + newExtra.reduce((a, c) => a + c.quantity, 0)
        + newSide.reduce((a, c) => a + c.quantity, 0);
      toast.success(`${t.deckImported} (${total})`);
    } catch (err) {
      console.error('Import YDK error:', err);
      toast.error(t.invalidDeck);
    }
  };

  const handleSaveDeck = async (name: string, description: string, isPublic: boolean) => {
    await saveDeck(name, mainDeck, extraDeck, sideDeck, tokensDeck, description, isPublic, currentDeckId || undefined);
  };

  const handleLoadSavedDeck = (deck: any) => {
    const { mainDeck: main, extraDeck: extra, sideDeck: side, tokensDeck: tokens } = loadDeck(deck);
    setMainDeck(main);
    setExtraDeck(extra);
    setSideDeck(side);
    setTokensDeck(tokens);
    setCurrentDeckId(deck.id);
    toast.success(`Deck "${deck.name}" carregado!`);
  };

  const handleAddRecognizedCards = useCallback((cards: YugiohCard[], deckType?: 'main' | 'extra' | 'side', quantities?: number[]) => {
    const targetDeckType = deckType || 'main';
    const deckQuantities = quantities || cards.map(() => 1);
    
    if (targetDeckType === 'main') {
      setMainDeck((prevMain) => {
        let newDeck = [...prevMain];
        
        cards.forEach((card, index) => {
          const maxCopies = getMaxCopiesAdvanced(card);
          if (maxCopies <= 0) return;
          const quantityToAdd = Math.min(deckQuantities[index] || 1, maxCopies);
          const totalInDeck = newDeck.reduce((acc, c) => acc + c.quantity, 0);
          if (totalInDeck >= 60) return;
          
          const totalCopies = newDeck.filter(c => c.id === card.id).reduce((acc, c) => acc + c.quantity, 0);
          const availableSlots = Math.min(maxCopies - totalCopies, quantityToAdd);
          if (availableSlots <= 0) return;
          
          const existing = newDeck.find((c) => c.id === card.id);
          if (existing) {
            newDeck = newDeck.map((c) =>
              c.id === card.id ? { ...c, quantity: Math.min(c.quantity + availableSlots, maxCopies) } : c
            );
          } else {
            newDeck = [...newDeck, { ...card, quantity: availableSlots }];
          }
        });
        
        return newDeck;
      });
    } else if (targetDeckType === 'extra') {
      setExtraDeck((prevExtra) => {
        let newDeck = [...prevExtra];
        
        cards.forEach((card, index) => {
          const maxCopies = getMaxCopiesAdvanced(card);
          if (maxCopies <= 0) return;
          const quantityToAdd = Math.min(deckQuantities[index] || 1, maxCopies);
          const totalInDeck = newDeck.reduce((acc, c) => acc + c.quantity, 0);
          if (totalInDeck >= 15) return;
          
          const totalCopies = newDeck.filter(c => c.id === card.id).reduce((acc, c) => acc + c.quantity, 0);
          const availableSlots = Math.min(maxCopies - totalCopies, quantityToAdd);
          if (availableSlots <= 0) return;
          
          const existing = newDeck.find((c) => c.id === card.id);
          if (existing) {
            newDeck = newDeck.map((c) =>
              c.id === card.id ? { ...c, quantity: Math.min(c.quantity + availableSlots, maxCopies) } : c
            );
          } else {
            newDeck = [...newDeck, { ...card, quantity: availableSlots }];
          }
        });
        
        return newDeck;
      });
    } else if (targetDeckType === 'side') {
      setSideDeck((prevSide) => {
        let newDeck = [...prevSide];
        
        cards.forEach((card, index) => {
          const maxCopies = getMaxCopiesAdvanced(card);
          if (maxCopies <= 0) return;
          const quantityToAdd = Math.min(deckQuantities[index] || 1, maxCopies);
          const totalInDeck = newDeck.reduce((acc, c) => acc + c.quantity, 0);
          if (totalInDeck >= 15) return;
          
          const totalCopies = newDeck.filter(c => c.id === card.id).reduce((acc, c) => acc + c.quantity, 0);
          const availableSlots = Math.min(maxCopies - totalCopies, quantityToAdd);
          if (availableSlots <= 0) return;
          
          const existing = newDeck.find((c) => c.id === card.id);
          if (existing) {
            newDeck = newDeck.map((c) =>
              c.id === card.id ? { ...c, quantity: Math.min(c.quantity + availableSlots, maxCopies) } : c
            );
          } else {
            newDeck = [...newDeck, { ...card, quantity: availableSlots }];
          }
        });
        
        return newDeck;
      });
    }

  }, []);

  const canAddToMain = selectedCard
    ? !isExtraDeckCard(selectedCard) &&
      getTotalCount(mainDeck) < 60 &&
      getCardCount(selectedCard.id) < 3
    : false;

  const canAddToExtra = selectedCard
    ? isExtraDeckCard(selectedCard) &&
      (getTotalCount(extraDeck) + getTotalCount(tokensDeck)) < 20 &&
      getCardCount(selectedCard.id) < 3
    : false;

  const canAddToSide = selectedCard
    ? getTotalCount(sideDeck) < 15 && getCardCount(selectedCard.id) < 3
    : false;

  const canAddToTokens = selectedCard
    ? isTokenCard(selectedCard) &&
      getTotalCount(tokensDeck) < 5 &&
      (getTotalCount(extraDeck) + getTotalCount(tokensDeck)) < 20
    : false;

  const hasDeck = mainDeck.length > 0 || extraDeck.length > 0 || sideDeck.length > 0;

  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />
      
      <div className="pt-16 h-[calc(100dvh-3.5rem-env(safe-area-inset-bottom))] md:h-[100dvh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">{t.title}</h1>
          </div>
          
          <div className="flex items-center gap-2 flex-wrap">
            {/* AI Recognition Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRecognitionModalOpen(true)}
              className="gap-1"
            >
              <Wand2 className="h-3 w-3" />
              <span className="hidden sm:inline">IA</span>
            </Button>
            
            {/* Save/Load Buttons */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLoadModalOpen(true)}
              className="gap-1"
            >
              <FolderOpen className="h-3 w-3" />
              <span className="hidden sm:inline">{t.load || 'Load'}</span>
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSaveModalOpen(true)}
              disabled={!hasDeck}
              className="gap-1"
            >
              <Save className="h-3 w-3" />
              <span className="hidden sm:inline">{t.save || 'Save'}</span>
            </Button>
            
            {/* Language indicator (English only) */}
            <Button
              variant="default"
              size="sm"
              disabled
              className="gap-1"
            >
              <Globe className="h-3 w-3" />
              EN
            </Button>
          </div>
        </div>

        {/* Mobile Tabs */}
        <div className="md:hidden min-h-0 flex-1 flex flex-col">
          <Tabs value={mobileTab} onValueChange={(v) => setMobileTab(v as 'search' | 'deck')} className="min-h-0 flex-1 flex flex-col">
            <TabsList className="w-full grid grid-cols-2 rounded-none">
              <TabsTrigger value="search" className="gap-2">
                <Search className="h-4 w-4" />
                {t.search}
              </TabsTrigger>
              <TabsTrigger value="deck" className="gap-2">
                <Layers className="h-4 w-4" />
                {t.deck}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="search" className="min-h-0 flex-1 mt-0 overflow-y-auto">
              <CardSearchPanel language={language} onCardClick={handleCardClick} />
            </TabsContent>
            <TabsContent value="deck" className="min-h-0 flex-1 mt-0 overflow-y-auto">
              <DeckPanel
                mainDeck={mainDeck}
                extraDeck={extraDeck}
                sideDeck={sideDeck}
                tokensDeck={tokensDeck}
                language={language}
                onRemoveCard={handleRemoveCard}
                onAddQuantity={handleAddQuantity}
                onRemoveQuantity={handleRemoveQuantity}
                onClearDeck={handleClearDeck}
                onExportDeck={handleExportDeck}
                onImportDeck={handleImportDeck}
                onCardClick={handleCardClick}
              />
            </TabsContent>
          </Tabs>
        </div>

        {/* Desktop Resizable Panels */}
        <div className="hidden md:flex min-h-0 flex-1 overflow-hidden">
          <ResizablePanelGroup direction="horizontal">
            <ResizablePanel defaultSize={35} minSize={25} maxSize={50}>
              <CardSearchPanel language={language} onCardClick={handleCardClick} />
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={65}>
              <DeckPanel
                mainDeck={mainDeck}
                extraDeck={extraDeck}
                sideDeck={sideDeck}
                tokensDeck={tokensDeck}
                language={language}
                onRemoveCard={handleRemoveCard}
                onAddQuantity={handleAddQuantity}
                onRemoveQuantity={handleRemoveQuantity}
                onClearDeck={handleClearDeck}
                onExportDeck={handleExportDeck}
                onImportDeck={handleImportDeck}
                onCardClick={handleCardClick}
              />
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </div>

      {/* Card Detail Modal */}
      <CardDetailModal
        card={selectedCard}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onAddToDeck={handleAddToDeck}
        language={language}
        canAddToMain={canAddToMain}
        canAddToExtra={canAddToExtra}
        canAddToSide={canAddToSide}
        canAddToTokens={canAddToTokens}
        isExtraDeckCard={selectedCard ? isExtraDeckCard(selectedCard) : false}
      />

      {/* Save Deck Modal */}
      <SaveDeckModal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onSave={handleSaveDeck}
        isLoading={isSavingLoading}
        isUpdate={!!currentDeckId}
      />

      {/* Load Deck Modal */}
      <LoadDeckModal
        open={loadModalOpen}
        onClose={() => setLoadModalOpen(false)}
        onLoad={handleLoadSavedDeck}
        onDelete={deleteDeck}
        decks={savedDecks}
        isLoading={isSavingLoading}
        isLoggedIn={isLoggedIn}
      />

      {/* Card Recognition Modal */}
      <CardRecognitionModal
        open={recognitionModalOpen}
        onClose={() => setRecognitionModalOpen(false)}
        onAddCards={handleAddRecognizedCards}
      />
    </div>
  );
};

export default DeckBuilder;
