import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { 
  Layers, 
  Hand, 
  RotateCcw,
  Shuffle,
  X,
  Eye,
  EyeOff,
  Upload,
  Minus,
  BookOpen,
  Maximize2,
  Minimize2,
  Search,
  GripVertical,
  Move,
  ArrowLeftRight,
  Zap,
  Ban,
  Plus
} from 'lucide-react';
import { DeckCard } from '@/components/deckbuilder/DeckPanel';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { DuelFieldBoard, FieldState, FieldZoneType, GameCard } from './DuelFieldBoard';
import { CardEffectModal } from './CardEffectModal';
import { ZonePlacementModal } from './ZonePlacementModal';
import { SmartPlacementModal } from './SmartPlacementModal';
import { SmartCardContextMenu, type SmartCardAction } from './SmartCardContextMenu';
import { ZoneViewerModal } from './ZoneViewerModal';
import { FieldCardActionsModal } from './FieldCardActionsModal';
import { SideDeckSwapModal } from './SideDeckSwapModal';
import { ArenaEquipmentButton } from './ArenaEquipmentButton';
import { useArenaEquipment } from '@/hooks/useArenaEquipment';
import { useDraggable } from '@/hooks/useDraggable';
import { toast } from 'sonner';
import {
  canUseZoneForCard,
  moveFieldCard,
  resolveExtraSummon,
  resolvePendulumSummon,
  isPendulum,
  isMonster,
  reviveCardFromPile,
  sendFieldCardToGraveyard,
  toPublicCard,
  type PileZone,
  type SingleFieldZone,
} from '@/utils/arenaSmartClick';

interface DuelDeckViewerProps {
  isOpen: boolean;
  onClose: () => void;
  deck: DeckCard[];
  extraDeck: DeckCard[];
  sideDeck: DeckCard[];
  onLoadDeck: () => void;
  duelId?: string;
  currentUserId?: string;
  opponentUsername?: string;
  embedded?: boolean;
  /** TCG type of the duel — when 'rush_duel', applies Rush Duel rules (3x3 board, draw-up-to-5). */
  tcgType?: string | null;
  mobileArenaMode?: boolean;
  quickDrawSignal?: number;
}

const EXTRA_DECK_TYPES = ['Fusion', 'Synchro', 'XYZ', 'Link'];

const MONSTER_ZONES: FieldZoneType[] = ['monster1', 'monster2', 'monster3', 'monster4', 'monster5'];
const EXTRA_MONSTER_ZONES: FieldZoneType[] = ['extraMonster1', 'extraMonster2'];
const SPELL_TRAP_ZONES: FieldZoneType[] = ['spell1', 'spell2', 'spell3', 'spell4', 'spell5'];

type CardSourceZone = 'hand' | 'deck' | 'extraDeck' | 'graveyard' | 'banished';

const isSpellCard = (type: string): boolean => {
  return type.toLowerCase().includes('spell') && !type.toLowerCase().includes('trap');
};

const isTrapCard = (type: string): boolean => {
  return type.toLowerCase().includes('trap');
};

const isSpellOrTrap = (type: string): boolean => {
  return isSpellCard(type) || isTrapCard(type);
};

const isMonsterCard = (type: string): boolean => {
  if (isSpellCard(type) || isTrapCard(type)) return false;
  return type.toLowerCase().includes('monster');
};

const isTokenCard = (card: GameCard): boolean => {
  return card.name.toLowerCase().includes('token') || 
         card.type.toLowerCase().includes('token');
};

interface PriorityZoneResult {
  zone: FieldZoneType | null;
  faceDown: boolean;
}

const isFieldSpell = (card: GameCard): boolean => {
  const type = card.type?.toLowerCase() || '';
  const name = card.name?.toLowerCase() || '';
  const race = card.race?.toLowerCase() || '';
  return type.includes('field') || name.includes('field') || race === 'field';
};

const findPriorityZone = (
  card: GameCard,
  sourceZone: CardSourceZone,
  occupiedZones: FieldZoneType[]
): PriorityZoneResult => {
  const isMonster = isMonsterCard(card.type);
  const isSpellOrTrapCard = isSpellOrTrap(card.type);
  const isExtraDeck = isExtraDeckCardType(card.type);
  const isToken = isTokenCard(card);
  const isField = isFieldSpell(card);

  const isZoneOccupied = (zone: FieldZoneType) => occupiedZones.includes(zone);

  if (isField) {
    if (!isZoneOccupied('fieldSpell')) {
      return { zone: 'fieldSpell', faceDown: false };
    }
  } else if (isMonster || isToken) {
    let priorityZones: FieldZoneType[];
    
    if (isExtraDeck && !isToken) {
      priorityZones = ['extraMonster1', 'monster1', 'monster2', 'monster3', 'monster4', 'monster5'];
    } else {
      priorityZones = MONSTER_ZONES;
    }

    for (const zone of priorityZones) {
      if (!isZoneOccupied(zone)) {
        return { zone, faceDown: false };
      }
    }
  } else if (isSpellOrTrapCard) {
    for (const zone of SPELL_TRAP_ZONES) {
      if (!isZoneOccupied(zone)) {
        return { zone, faceDown: true };
      }
    }
  }

  return { zone: null, faceDown: false };
};

const isExtraDeckCardType = (type: string): boolean => {
  return EXTRA_DECK_TYPES.some((t) => type.includes(t));
};

const generateInstanceId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

const CARD_BACK_URL = 'https://images.ygoprodeck.com/images/cards/back_high.jpg';

const INITIAL_FIELD_STATE: FieldState = {
  monster1: null,
  monster2: null,
  monster3: null,
  monster4: null,
  monster5: null,
  spell1: null,
  spell2: null,
  spell3: null,
  spell4: null,
  spell5: null,
  extraMonster1: null,
  extraMonster2: null,
  fieldSpell: null,
  graveyard: [],
  banished: [],
  extraDeck: [],
  deck: [],
  sideDeck: [],
  hand: [],
};

export const DuelDeckViewer = ({
  isOpen,
  onClose,
  deck,
  extraDeck,
  sideDeck,
  onLoadDeck,
  duelId,
  currentUserId,
  opponentUsername,
  embedded = false,
  tcgType,
  mobileArenaMode = false,
  quickDrawSignal = 0,
}: DuelDeckViewerProps) => {
  const isRushDuel = tcgType === 'rush_duel';
  const [selectedEffectCard, setSelectedEffectCard] = useState<GameCard | null>(null);
  const [effectModalOpen, setEffectModalOpen] = useState(false);
  const [fieldState, setFieldState] = useState<FieldState>(INITIAL_FIELD_STATE);
  const { playmatUrl: equippedPlaymatUrl, sleeveUrl: equippedSleeveUrl } = useArenaEquipment();
  
  // Modal states
  const [placementModal, setPlacementModal] = useState<{ open: boolean; card: GameCard | null }>({ 
    open: false, 
    card: null 
  });
  const [viewerModal, setViewerModal] = useState<{ 
    open: boolean; 
    zone: FieldZoneType | 'hand' | null 
  }>({ open: false, zone: null });
  const [cardActionsModal, setCardActionsModal] = useState<{ 
    open: boolean; 
    card: GameCard | null; 
    zone: FieldZoneType | null 
  }>({ open: false, card: null, zone: null });
  
  // UI state
  const [isMinimized, setIsMinimized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [attachMode, setAttachMode] = useState<{ targetZone: FieldZoneType; cardToAttach: GameCard } | null>(null);
  const [showSideSwap, setShowSideSwap] = useState(false);
  /** Deck viewer open state blocks normal draws (hidden-information rule). */
  const [isShuffling, setIsShuffling] = useState(false);
  /** InstanceIds of hand cards temporarily revealed to opponent/spectators. */
  const [revealedHandIds, setRevealedHandIds] = useState<string[]>([]);
  const [deckContextMenu, setDeckContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [smartSelection, setSmartSelection] = useState<{
    card: GameCard;
    source: 'hand' | 'field' | 'extraDeck';
    zone?: SingleFieldZone;
    materialIds: string[];
  } | null>(null);
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([]);
  const [pendulumOpen, setPendulumOpen] = useState(false);
  const [pendulumIds, setPendulumIds] = useState<string[]>([]);
  const [smartPlacementZone, setSmartPlacementZone] = useState<FieldZoneType | null>(null);
  const [cardContextMenu, setCardContextMenu] = useState<{
    card: GameCard;
    source: 'hand' | 'field' | 'pile';
    zone?: FieldZoneType;
    index?: number;
    x: number;
    y: number;
  } | null>(null);
  const revealTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const shuffleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mobileDrag, setMobileDrag] = useState<{
    card: GameCard;
    sourceZone: 'hand';
    startX: number;
    startY: number;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);

  // Draggable functionality
  const { position, isDragging, elementRef, dragHandlers } = useDraggable({
    initialPosition: { x: 8, y: 80 },
  });

  // Persistent channel for broadcasting
  const [broadcastChannel, setBroadcastChannel] = useState<ReturnType<typeof supabase.channel> | null>(null);
  const broadcastStateRef = useRef<() => void>(() => {});
  const broadcastChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const broadcastReadyRef = useRef(false);
  const isOpenRef = useRef(isOpen);
  const lastQuickDrawSignalRef = useRef(quickDrawSignal);
  const mobileDragRef = useRef(mobileDrag);

  useEffect(() => {
    mobileDragRef.current = mobileDrag;
  }, [mobileDrag]);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  /** True while the player is looking inside their own deck — normal draw is blocked. */
  const isDeckViewerOpen = viewerModal.open && viewerModal.zone === 'deck';
  const isDeckViewerOpenRef = useRef(isDeckViewerOpen);
  useEffect(() => {
    isDeckViewerOpenRef.current = isDeckViewerOpen;
  }, [isDeckViewerOpen]);

  useEffect(() => {
    return () => {
      Object.values(revealTimersRef.current).forEach(clearTimeout);
      if (shuffleTimerRef.current) clearTimeout(shuffleTimerRef.current);
    };
  }, []);


  // Setup broadcast channel
  useEffect(() => {
    if (!duelId || !currentUserId) return;
    
    const channel = supabase.channel(`deck-sync-${duelId}`, {
      config: { broadcast: { self: false } },
    });
    broadcastChannelRef.current = channel;
    broadcastReadyRef.current = false;

    channel
      .on('broadcast', { event: 'deck-state-request' }, ({ payload }) => {
        if (payload?.requesterId === currentUserId) return;
        if (payload?.requestedOpponentId && payload.requestedOpponentId !== currentUserId) return;

        if (isOpenRef.current) {
          broadcastStateRef.current();
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          broadcastReadyRef.current = true;
          setBroadcastChannel(channel);
          setTimeout(() => broadcastStateRef.current(), 0);
          setTimeout(() => broadcastStateRef.current(), 250);
        }
      });

    return () => {
      if (broadcastChannelRef.current === channel) {
        broadcastChannelRef.current = null;
        broadcastReadyRef.current = false;
      }
      supabase.removeChannel(channel);
      setBroadcastChannel(null);
    };
  }, [duelId, currentUserId]);

  // Broadcast state changes to opponent
  const broadcastState = useCallback(() => {
    const channel = broadcastChannelRef.current;
    if (!channel || !broadcastReadyRef.current || !currentUserId) return;

    const serializePublicCard = (card: GameCard | null) => {
      if (!card) return null;
      const publicCard = toPublicCard(card, CARD_BACK_URL);
      return {
        id: publicCard.id,
        name: publicCard.name,
        image: publicCard.card_images?.[0]?.image_url_small || CARD_BACK_URL,
        isFaceDown: publicCard.isFaceDown,
        position: publicCard.position,
        materials: publicCard.attachedCards?.length || 0,
        atk: publicCard.atk,
        def: publicCard.def,
        desc: publicCard.desc,
        type: publicCard.type,
        race: publicCard.race,
      };
    };
    
    const getFieldCards = (): { id: number; name: string; image: string; isFaceDown?: boolean; position?: string; materials?: number; zone: string }[] => {
      const zones: FieldZoneType[] = [
        'monster1', 'monster2', 'monster3', 'monster4', 'monster5',
        'spell1', 'spell2', 'spell3', 'spell4', 'spell5',
        'extraMonster1', 'extraMonster2', 'fieldSpell'
      ];
      
      return zones
        .map(zone => {
          const card = serializePublicCard(fieldState[zone] as GameCard | null);
          return card ? { ...card, zone } : null;
        })
        .filter((card): card is NonNullable<typeof card> => card !== null);
    };

    channel.send({
      type: 'broadcast',
      event: 'deck-state',
      payload: {
        userId: currentUserId,
        hand: fieldState.hand.length,
        /**
         * Hand cards sent as face-down placeholders. Only cards explicitly and
         * temporarily revealed carry their real identity.
         */
        handCards: fieldState.hand.map(c => {
          const revealed = revealedHandIds.includes(c.instanceId);
          return revealed
            ? {
                instanceId: c.instanceId,
                revealed: true,
                id: c.id,
                name: c.name,
                image: c.card_images?.[0]?.image_url_small || '',
                atk: c.atk,
                def: c.def,
                desc: c.desc,
                type: c.type,
                race: c.race,
              }
            : { instanceId: c.instanceId, revealed: false };
        }),
        field: getFieldCards(),

        monsterZones: {
          monster1: serializePublicCard(fieldState.monster1),
          monster2: serializePublicCard(fieldState.monster2),
          monster3: serializePublicCard(fieldState.monster3),
          monster4: serializePublicCard(fieldState.monster4),
          monster5: serializePublicCard(fieldState.monster5),
        },
        spellZones: {
          spell1: serializePublicCard(fieldState.spell1),
          spell2: serializePublicCard(fieldState.spell2),
          spell3: serializePublicCard(fieldState.spell3),
          spell4: serializePublicCard(fieldState.spell4),
          spell5: serializePublicCard(fieldState.spell5),
        },
        extraMonsterZones: {
          extraMonster1: serializePublicCard(fieldState.extraMonster1),
          extraMonster2: serializePublicCard(fieldState.extraMonster2),
        },
        fieldSpell: serializePublicCard(fieldState.fieldSpell),
        graveyard: fieldState.graveyard.map(serializePublicCard),
        banished: fieldState.banished.map(serializePublicCard),
        deckCount: fieldState.deck.length,
        extraCount: fieldState.extraDeck.length,
        playmatUrl: equippedPlaymatUrl,
        sleeveUrl: equippedSleeveUrl,
      }
    });
  }, [currentUserId, fieldState, equippedPlaymatUrl, equippedSleeveUrl, revealedHandIds]);

  useEffect(() => {
    broadcastStateRef.current = broadcastState;
  }, [broadcastState]);

  useEffect(() => {
    if (broadcastChannel && isOpen && currentUserId) {
      broadcastState();
    }
  }, [fieldState, broadcastState, broadcastChannel, isOpen, currentUserId]);

  // Initialize deck when loaded
  useEffect(() => {
    if (deck.length > 0 || extraDeck.length > 0 || sideDeck.length > 0) {
      const expandedDeck: GameCard[] = [];
      deck.forEach(card => {
        for (let i = 0; i < card.quantity; i++) {
          expandedDeck.push({ ...card, instanceId: generateInstanceId(), isFaceDown: false, position: 'attack' });
        }
      });

      const expandedExtra: GameCard[] = [];
      extraDeck.forEach(card => {
        for (let i = 0; i < card.quantity; i++) {
          expandedExtra.push({ ...card, instanceId: generateInstanceId(), isFaceDown: false, position: 'attack' });
        }
      });

      const expandedSide: GameCard[] = [];
      sideDeck.forEach(card => {
        for (let i = 0; i < card.quantity; i++) {
          expandedSide.push({ ...card, instanceId: generateInstanceId(), isFaceDown: false, position: 'attack' });
        }
      });

      // Duelverse 2.0 starts each digital duel with a shuffled Main Deck.
      const orderedDeck = shuffleArray(expandedDeck);

      // Rush Duel: opening hand of 5 cards drawn from the top.
      let openingHand: GameCard[] = [];
      let remainingDeck = orderedDeck;
      if (isRushDuel) {
        const drawCount = Math.min(5, orderedDeck.length);
        openingHand = orderedDeck.slice(0, drawCount).map(c => ({ ...c, isFaceDown: false }));
        remainingDeck = orderedDeck.slice(drawCount);
      }


      setFieldState({
        ...INITIAL_FIELD_STATE,
        deck: remainingDeck,
        extraDeck: expandedExtra,
        sideDeck: expandedSide,
        hand: openingHand,
      });
    }
  }, [deck, extraDeck, sideDeck]);

  const shuffleArray = <T,>(array: T[]): T[] => {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
  };

  /** Normal draw: always takes the current top card and only while the deck is closed. */
  const drawCard = useCallback(() => {
    if (isDeckViewerOpenRef.current) return;
    setFieldState(prev => {
      if (prev.deck.length === 0) return prev;
      const [drawnCard, ...remaining] = prev.deck;
      return {
        ...prev,
        deck: remaining,
        hand: [...prev.hand, { ...drawnCard, isFaceDown: false }],
      };
    });
  }, []);

  const drawMultiple = useCallback((count: number) => {
    if (isDeckViewerOpenRef.current) return;
    setFieldState(prev => {
      const toDraw = Math.min(count, prev.deck.length);
      if (toDraw === 0) return prev;

      const drawnCards = prev.deck.slice(0, toDraw).map(c => ({ ...c, isFaceDown: false }));

      return {
        ...prev,
        deck: prev.deck.slice(toDraw),
        hand: [...prev.hand, ...drawnCards],
      };
    });
  }, []);

  // Rush Duel: at the start of each turn, draw until you have 5 cards in hand.
  const drawUpToFive = useCallback(() => {
    if (isDeckViewerOpenRef.current) return;
    setFieldState(prev => {
      const need = 5 - prev.hand.length;
      if (need <= 0 || prev.deck.length === 0) return prev;
      const toDraw = Math.min(need, prev.deck.length);
      const drawnCards = prev.deck.slice(0, toDraw).map(c => ({ ...c, isFaceDown: false }));
      return {
        ...prev,
        deck: prev.deck.slice(toDraw),
        hand: [...prev.hand, ...drawnCards],
      };
    });
  }, []);

  /** Broadcasts a shuffle animation to opponent and spectators (never the order). */
  const notifyShuffleAnimation = useCallback(() => {
    setIsShuffling(true);
    if (shuffleTimerRef.current) clearTimeout(shuffleTimerRef.current);
    shuffleTimerRef.current = setTimeout(() => setIsShuffling(false), 1400);

    const channel = broadcastChannelRef.current;
    if (channel && broadcastReadyRef.current && currentUserId) {
      channel.send({
        type: 'broadcast',
        event: 'deck-shuffle',
        payload: { userId: currentUserId },
      });
    }
  }, [currentUserId]);

  /** Manual shuffle — the deck stays face-down for everyone during the animation. */
  const shuffleDeck = useCallback(() => {
    setDeckContextMenu(null);
    setViewerModal({ open: false, zone: null });
    notifyShuffleAnimation();
    setFieldState(prev => ({
      ...prev,
      deck: shuffleArray(prev.deck),
    }));
  }, [notifyShuffleAnimation]);

  /** Temporarily reveals a hand card to opponent and spectators. */
  const revealHandCard = useCallback((instanceId: string, durationMs = 9000) => {
    if (!instanceId) return;
    setRevealedHandIds(prev => (prev.includes(instanceId) ? prev : [...prev, instanceId]));

    const existing = revealTimersRef.current[instanceId];
    if (existing) clearTimeout(existing);
    revealTimersRef.current[instanceId] = setTimeout(() => {
      delete revealTimersRef.current[instanceId];
      setRevealedHandIds(prev => prev.filter(id => id !== instanceId));
    }, durationMs);
  }, []);


  const returnAllToDeck = useCallback(() => {
    setFieldState(prev => {
      const fieldZones: FieldZoneType[] = [
        'monster1', 'monster2', 'monster3', 'monster4', 'monster5',
        'spell1', 'spell2', 'spell3', 'spell4', 'spell5',
        'extraMonster1', 'extraMonster2', 'fieldSpell'
      ];
      
      const cardsFromField: GameCard[] = [];
      const extraCards: GameCard[] = [];
      
      fieldZones.forEach(zone => {
        const card = prev[zone] as GameCard | null;
        if (card) {
          // Return materials to GY
          if (card.attachedCards) {
            cardsFromField.push(...card.attachedCards);
          }
          // Check if extra deck card
          if (isExtraDeckCardType(card.type)) {
            extraCards.push({ ...card, attachedCards: undefined, isFaceDown: false });
          } else {
            cardsFromField.push({ ...card, attachedCards: undefined, isFaceDown: false });
          }
        }
      });

      const mainDeckCards = [
        ...prev.hand,
        ...cardsFromField.filter(c => !isExtraDeckCardType(c.type)),
        ...prev.graveyard.filter(c => !isExtraDeckCardType(c.type)),
        ...prev.banished.filter(c => !isExtraDeckCardType(c.type)),
      ];

      const extraDeckCards = [
        ...prev.extraDeck,
        ...extraCards,
        ...prev.graveyard.filter(c => isExtraDeckCardType(c.type)),
        ...prev.banished.filter(c => isExtraDeckCardType(c.type)),
      ];

      return {
        ...INITIAL_FIELD_STATE,
        deck: shuffleArray([...prev.deck, ...mainDeckCards]),
        extraDeck: extraDeckCards,
        sideDeck: prev.sideDeck,
      };
    });
  }, []);

  const getOccupiedZones = useCallback((): FieldZoneType[] => {
    const zones: FieldZoneType[] = [
      'monster1', 'monster2', 'monster3', 'monster4', 'monster5',
      'spell1', 'spell2', 'spell3', 'spell4', 'spell5',
      'extraMonster1', 'extraMonster2', 'fieldSpell'
    ];
    return zones.filter(zone => fieldState[zone] !== null);
  }, [fieldState]);

  const hasXYZOnField = useCallback((): boolean => {
    const monsterZones: FieldZoneType[] = ['monster1', 'monster2', 'monster3', 'monster4', 'monster5', 'extraMonster1', 'extraMonster2'];
    return monsterZones.some(zone => {
      const card = fieldState[zone];
      return card && !Array.isArray(card) && card.type && card.type.includes('XYZ');
    });
  }, [fieldState]);

  const handlePlaceCard = useCallback((zone: FieldZoneType, faceDown: boolean, position: 'attack' | 'defense') => {
    const card = placementModal.card;
    if (!card) return;

    setFieldState(prev => {
      // Remove from hand
      const handIndex = prev.hand.findIndex(c => c.instanceId === card.instanceId);
      if (handIndex === -1) return prev;

      const newHand = [...prev.hand];
      newHand.splice(handIndex, 1);

      const placedCard: GameCard = {
        ...card,
        isFaceDown: faceDown,
        position: position,
      };

      return {
        ...prev,
        hand: newHand,
        [zone]: placedCard,
      };
    });

    setPlacementModal({ open: false, card: null });
  }, [placementModal.card]);

  const clearSmartClick = useCallback(() => {
    setSmartSelection(null);
    setSelectedMaterialIds([]);
    setSmartPlacementZone(null);
  }, []);

  const handleZoneClick = useCallback((zone: FieldZoneType) => {
    if (['graveyard', 'banished', 'extraDeck', 'deck', 'sideDeck'].includes(zone)) {
      setViewerModal({ open: true, zone });
      return;
    }
    if (!smartSelection) return;
    if (!canUseZoneForCard(smartSelection.card, zone)) {
      toast.error('Essa carta não pode ser colocada nessa zona.');
      return;
    }
    if (smartSelection.source === 'field' && smartSelection.zone) {
      setFieldState(prev => moveFieldCard(prev, smartSelection.zone as SingleFieldZone, zone));
      clearSmartClick();
      return;
    }
    setSmartPlacementZone(zone);
  }, [smartSelection, clearSmartClick]);

  const handleCardOnFieldClick = useCallback((card: GameCard, zone: FieldZoneType) => {
    if (attachMode) {
      const cardToAttach = attachMode.cardToAttach;
      const targetCard = fieldState[zone as keyof FieldState];
      
      // Check if target is an XYZ monster
      const isTargetXYZ = targetCard && !Array.isArray(targetCard) && targetCard.type && targetCard.type.includes('XYZ');
      
      if (!isTargetXYZ) {
        // Cancel attach mode if not XYZ
        setAttachMode(null);
        setCardActionsModal({ open: true, card, zone });
        return;
      }
      
      setFieldState(prev => {
        const currentTarget = prev[zone as keyof FieldState];
        if (!currentTarget || Array.isArray(currentTarget)) return prev;

        // Remove the card from graveyard (XYZ materials come from graveyard only)
        const newGraveyard = prev.graveyard.filter(c => c.instanceId !== cardToAttach.instanceId);

        // Add the card as material
        const updatedTarget: GameCard = {
          ...(currentTarget as GameCard),
          attachedCards: [...((currentTarget as GameCard).attachedCards || []), cardToAttach]
        };

        return {
          ...prev,
          [zone]: updatedTarget,
          graveyard: newGraveyard,
        } as FieldState;
      });
      setAttachMode(null);
      return;
    }
    
    if (smartSelection?.source === 'extraDeck') {
      if (canUseZoneForCard(smartSelection.card, zone)) setSmartPlacementZone(zone);
      return;
    }
    if (smartSelection?.source === 'hand') {
      toast.error('A zona está ocupada. Escolha uma zona livre.');
      return;
    }
    if (smartSelection?.source === 'field') {
      if (smartSelection.card.instanceId === card.instanceId) {
        setCardActionsModal({ open: true, card, zone });
        setSmartSelection(null);
      } else if (isMonsterCard(smartSelection.card.type) && isMonsterCard(card.type)) {
        const ids = [...new Set([...smartSelection.materialIds, smartSelection.card.instanceId, card.instanceId])];
        setSelectedMaterialIds(ids);
        setSmartSelection(null);
        toast.success(`${ids.length} matérias selecionadas. Abra o Extra Deck e escolha a invocação.`);
      } else {
        setSmartSelection({ card, source: 'field', zone: zone as SingleFieldZone, materialIds: [] });
      }
      return;
    }
    if (selectedMaterialIds.length > 0 && isMonsterCard(card.type)) {
      setSelectedMaterialIds(ids => ids.includes(card.instanceId) ? ids.filter(id => id !== card.instanceId) : [...ids, card.instanceId]);
      return;
    }
    setSmartSelection({ card, source: 'field', zone: zone as SingleFieldZone, materialIds: [] });
  }, [attachMode, fieldState, smartSelection, selectedMaterialIds]);

  const handleCardDrop = useCallback((zone: FieldZoneType, card: GameCard & { sourceZone?: FieldZoneType | 'hand' }) => {
    const sourceZone = card.sourceZone;
    const singleCardZones = ['monster1', 'monster2', 'monster3', 'monster4', 'monster5',
      'spell1', 'spell2', 'spell3', 'spell4', 'spell5', 'extraMonster1', 'extraMonster2', 'fieldSpell'];
    if (sourceZone && singleCardZones.includes(sourceZone)) {
      setFieldState(prev => moveFieldCard(prev, sourceZone as SingleFieldZone, zone));
      return;
    }

    // Handle dropped card from drag and drop
    setFieldState(prev => {
      const sourceZone = card.sourceZone;
      const newState = { ...prev };

      // Remove from source zone
      if (sourceZone) {
        // Remove sourceZone from card data
        const cleanCard = { ...card };
        delete (cleanCard as any).sourceZone;

        // Check if source is a single-card zone
        const singleCardZones = ['monster1', 'monster2', 'monster3', 'monster4', 'monster5',
          'spell1', 'spell2', 'spell3', 'spell4', 'spell5',
          'extraMonster1', 'extraMonster2', 'fieldSpell'] as const;

        if (singleCardZones.includes(sourceZone as any)) {
          // When moving from a field zone, detach XYZ materials to graveyard
          const fieldCard = newState[sourceZone] as GameCard | null;
          if (fieldCard?.attachedCards && fieldCard.attachedCards.length > 0) {
            newState.graveyard = [...newState.graveyard, ...fieldCard.attachedCards];
          }
          newState[sourceZone] = null;
        } else if (['graveyard', 'banished', 'deck', 'extraDeck', 'sideDeck'].includes(sourceZone)) {
          const sourceArray = [...(newState[sourceZone as keyof FieldState] as GameCard[])];
          const idx = sourceArray.findIndex(c => c.instanceId === cleanCard.instanceId);
          if (idx !== -1) {
            sourceArray.splice(idx, 1);
            (newState as any)[sourceZone] = sourceArray;
          }
        }
      }

      // Remove from hand if present
      const handIndex = newState.hand.findIndex(c => c.instanceId === card.instanceId);
      if (handIndex !== -1) {
        const newHand = [...newState.hand];
        newHand.splice(handIndex, 1);
        newState.hand = newHand;
      }

      // Clean card data before placing
      const placedCard = { ...card, isFaceDown: false, attachedCards: undefined };
      delete (placedCard as any).sourceZone;
      
      // Place in target zone
      if (zone === 'graveyard') {
        newState.graveyard = [...newState.graveyard, placedCard];
      } else if (zone === 'banished') {
        newState.banished = [...newState.banished, placedCard];
      } else if (zone === 'deck') {
        newState.deck = [...newState.deck, placedCard];
      } else if (zone === 'sideDeck') {
        newState.sideDeck = [...newState.sideDeck, placedCard];
      } else if (zone === 'extraDeck') {
        newState.extraDeck = [...newState.extraDeck, placedCard];
      } else {
        // Single card zone - check if occupied
        if (newState[zone] !== null) {
          return prev; // Zone occupied, don't drop
        }
        (newState as any)[zone] = { ...placedCard, position: 'attack' };
      }

      return newState;
    });
  }, []);

  // Handle drop on hand zone
  const handleHandDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const cardData = e.dataTransfer.getData('application/json');
    if (!cardData) return;

    try {
      const card = JSON.parse(cardData) as GameCard & { sourceZone?: FieldZoneType };
      
      // Prevent duplicating if already in hand (dragging from hand to hand)
      if ((card as any).sourceZone === 'hand') {
        return;
      }
      
      const sourceZone = card.sourceZone;
      const singleCardZones = ['monster1', 'monster2', 'monster3', 'monster4', 'monster5',
        'spell1', 'spell2', 'spell3', 'spell4', 'spell5', 'extraMonster1', 'extraMonster2', 'fieldSpell'];
      if (sourceZone && singleCardZones.includes(sourceZone)) {
        setFieldState(prev => moveFieldCard(prev, sourceZone as SingleFieldZone, 'hand'));
        return;
      }

      setFieldState(prev => {
        const newState = { ...prev };

        // Remove from source zone
        if (sourceZone) {
          const singleCardZones = ['monster1', 'monster2', 'monster3', 'monster4', 'monster5',
            'spell1', 'spell2', 'spell3', 'spell4', 'spell5',
            'extraMonster1', 'extraMonster2', 'fieldSpell'] as const;

          if (singleCardZones.includes(sourceZone as any)) {
            // Send materials to GY
            const fieldCard = newState[sourceZone] as GameCard;
            if (fieldCard?.attachedCards) {
              newState.graveyard = [...newState.graveyard, ...fieldCard.attachedCards];
            }
            newState[sourceZone] = null;
          } else if (['graveyard', 'banished', 'deck', 'extraDeck', 'sideDeck'].includes(sourceZone)) {
            const sourceArray = [...(newState[sourceZone as keyof FieldState] as GameCard[])];
            const idx = sourceArray.findIndex(c => c.instanceId === card.instanceId);
            if (idx !== -1) {
              sourceArray.splice(idx, 1);
              (newState as any)[sourceZone] = sourceArray;
            }
          }
        }

        // Add to hand
        const cleanCard = { ...card, isFaceDown: false, attachedCards: undefined };
        delete (cleanCard as any).sourceZone;
        newState.hand = [...newState.hand, cleanCard];

        return newState;
      });
    } catch (err) {
      console.error('Failed to parse dropped card:', err);
    }
  }, []);

  const handleHandCardClick = useCallback((card: GameCard) => {
    if (smartSelection?.source === 'hand' && smartSelection.card.instanceId === card.instanceId) {
      setSelectedEffectCard(card);
      setEffectModalOpen(true);
      setSmartSelection(null);
      return;
    }
    setSelectedMaterialIds([]);
    setSmartSelection({ card, source: 'hand', materialIds: [] });
  }, [smartSelection]);

  const handleSmartPlacement = useCallback((faceDown: boolean, position: 'attack' | 'defense') => {
    if (!smartSelection || !smartPlacementZone) return;
    if (smartSelection.source === 'hand') {
      setFieldState(prev => {
        if (prev[smartPlacementZone as SingleFieldZone]) return prev;
        const sourceCard = prev.hand.find(item => item.instanceId === smartSelection.card.instanceId);
        if (!sourceCard) return prev;
        const pendulumScale = sourceCard.type.toLowerCase().includes('pendulum') && ['spell1', 'spell5'].includes(smartPlacementZone);
        return {
          ...prev,
          hand: prev.hand.filter(item => item.instanceId !== sourceCard.instanceId),
          [smartPlacementZone]: { ...sourceCard, isFaceDown: pendulumScale ? false : faceDown, position },
        };
      });
    } else if (smartSelection.source === 'extraDeck') {
      if (isPendulum(smartSelection.card) && smartSelection.card.isFaceDown === false && smartSelection.materialIds.length === 0) {
        const zone = smartPlacementZone as SingleFieldZone;
        if (fieldState[zone]) { toast.error('A zona está ocupada.'); return; }
        setFieldState(prev => ({ ...prev, extraDeck: prev.extraDeck.filter(c => c.instanceId !== smartSelection.card.instanceId), [zone]: { ...smartSelection.card, isFaceDown: false, position } }));
        clearSmartClick();
        return;
      }
      const next = resolveExtraSummon(
        fieldState,
        smartSelection.card.instanceId,
        smartPlacementZone as SingleFieldZone,
        smartSelection.materialIds,
        position,
      );
      if (next === fieldState) {
        toast.error('Confira as matérias e a zona escolhida. Nenhuma carta foi movida.');
        return;
      }
      setFieldState(next);
    }
    clearSmartClick();
  }, [smartSelection, smartPlacementZone, fieldState, clearSmartClick]);

  const finishMobileHandDrag = useCallback((clientX: number, clientY: number) => {
    const drag = mobileDragRef.current;
    if (!drag) return;

    const targetElement = document
      .elementFromPoint(clientX, clientY)
      ?.closest<HTMLElement>('[data-field-zone]');
    const targetZone = targetElement?.dataset.fieldZone;

    if (targetZone && targetZone !== 'hand' && drag.moved) {
      handleCardDrop(targetZone as FieldZoneType, { ...drag.card, sourceZone: drag.sourceZone });
    } else if (!drag.moved) {
      handleHandCardClick(drag.card);
    }

    setMobileDrag(null);
  }, [handleCardDrop, handleHandCardClick]);

  const beginMobileHandDrag = useCallback((card: GameCard, e: React.PointerEvent<HTMLElement>) => {
    if (!mobileArenaMode) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setMobileDrag({
      card,
      sourceZone: 'hand',
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      moved: false,
    });
  }, [mobileArenaMode]);

  const moveMobileHandDrag = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const drag = mobileDragRef.current;
    if (!drag) return;

    e.preventDefault();
    const distance = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    setMobileDrag({
      ...drag,
      x: e.clientX,
      y: e.clientY,
      moved: drag.moved || distance > 8,
    });
  }, []);

  useEffect(() => {
    if (quickDrawSignal === lastQuickDrawSignalRef.current) return;
    lastQuickDrawSignalRef.current = quickDrawSignal;
    drawCard();
  }, [quickDrawSignal, drawCard]);

  const endMobileHandDrag = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (!mobileDragRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    finishMobileHandDrag(e.clientX, e.clientY);
  }, [finishMobileHandDrag]);

  const searchCardInDeck = useCallback((cardName: string) => {
    if (!cardName.trim()) return;
    
    setFieldState(prev => {
      const lowerQuery = cardName.toLowerCase();
      const cardIndex = prev.deck.findIndex(c => 
        c.name.toLowerCase().includes(lowerQuery)
      );
      
      if (cardIndex === -1) return prev;
      
      const newDeck = [...prev.deck];
      const [foundCard] = newDeck.splice(cardIndex, 1);

      // Searching the deck reveals the card taken (temporarily) to everyone.
      revealHandCard(foundCard.instanceId);

      return {
        ...prev,
        deck: newDeck,
        hand: [...prev.hand, { ...foundCard, isFaceDown: false }],
      };
    });
    setSearchQuery('');
    setShowSearch(false);
  }, [revealHandCard]);


  // Card actions from modal
  const handleFieldCardAction = useCallback((action: string) => {
    const { card, zone } = cardActionsModal;
    if (!card || !zone) return;

    const singleCardZones = ['monster1', 'monster2', 'monster3', 'monster4', 'monster5',
      'spell1', 'spell2', 'spell3', 'spell4', 'spell5',
      'extraMonster1', 'extraMonster2', 'fieldSpell'] as const;

    setFieldState(prev => {
      const currentCard = prev[zone as keyof FieldState];
      if (!currentCard || Array.isArray(currentCard)) return prev;

      let updates: Partial<FieldState> = {};
      
      switch (action) {
        case 'flipUp':
          updates = { [zone]: { ...(currentCard as GameCard), isFaceDown: false } };
          break;
        case 'flipDown':
          updates = { [zone]: { ...(currentCard as GameCard), isFaceDown: true } };
          break;
        case 'togglePosition': {
          const gc = currentCard as GameCard;
          updates = { 
            [zone]: { ...gc, position: gc.position === 'attack' ? 'defense' : 'attack' }
          };
          break;
        }
        case 'toGraveyard': {
          return sendFieldCardToGraveyard(prev, zone as SingleFieldZone);
        }
        case 'toBanished': {
          const materials = card.attachedCards || [];
          updates = { 
            [zone]: null, 
            banished: [...prev.banished, { ...card, isFaceDown: false, attachedCards: undefined }],
            graveyard: [...prev.graveyard, ...materials]
          };
          break;
        }
        case 'toHand': {
          const materials = card.attachedCards || [];
          updates = { 
            [zone]: null, 
            hand: [...prev.hand, { ...card, isFaceDown: false, attachedCards: undefined }],
            graveyard: [...prev.graveyard, ...materials]
          };
          break;
        }
        case 'toTopDeck': {
          const materials = card.attachedCards || [];
          updates = { 
            [zone]: null, 
            deck: [{ ...card, isFaceDown: false, attachedCards: undefined }, ...prev.deck],
            graveyard: [...prev.graveyard, ...materials]
          };
          break;
        }
        case 'toBottomDeck': {
          const materials = card.attachedCards || [];
          updates = { 
            [zone]: null, 
            deck: [...prev.deck, { ...card, isFaceDown: false, attachedCards: undefined }],
            graveyard: [...prev.graveyard, ...materials]
          };
          break;
        }
        case 'shuffleIntoDeck': {
          const materials = card.attachedCards || [];
          updates = { 
            [zone]: null, 
            deck: shuffleArray([...prev.deck, { ...card, isFaceDown: false, attachedCards: undefined }]),
            graveyard: [...prev.graveyard, ...materials]
          };
          break;
        }
        case 'toExtraDeck': {
          const materials = card.attachedCards || [];
          updates = { 
            [zone]: null, 
            extraDeck: [...prev.extraDeck, { ...card, isFaceDown: false, attachedCards: undefined }],
            graveyard: [...prev.graveyard, ...materials]
          };
          break;
        }
      }
      
      return { ...prev, ...updates } as FieldState;
    });
    
    setCardActionsModal({ open: false, card: null, zone: null });
  }, [cardActionsModal]);

  // Ref to track if detach is in progress to prevent double-clicks
  const isDetachingRef = useRef(false);

  const handleDetachMaterial = useCallback((materialIndex: number) => {
    // Prevent double-click processing
    if (isDetachingRef.current) return;
    
    const { card, zone } = cardActionsModal;
    if (!card || !zone || !card.attachedCards) return;

    // Validate index before proceeding
    if (materialIndex < 0 || materialIndex >= card.attachedCards.length) return;

    // Set flag to prevent additional clicks
    isDetachingRef.current = true;

    // Close the modal immediately
    setCardActionsModal({ open: false, card: null, zone: null });

    setFieldState(prev => {
      const currentCard = prev[zone] as GameCard;
      if (!currentCard?.attachedCards) return prev;
      
      // Double-check index is still valid in current state
      if (materialIndex >= currentCard.attachedCards.length) {
        isDetachingRef.current = false;
        return prev;
      }

      const newMaterials = [...currentCard.attachedCards];
      const detachedResult = newMaterials.splice(materialIndex, 1);
      
      // Ensure we actually detached something
      if (detachedResult.length === 0) {
        isDetachingRef.current = false;
        return prev;
      }
      
      const detached = detachedResult[0];

      // Reset flag after successful operation
      setTimeout(() => {
        isDetachingRef.current = false;
      }, 100);

      return {
        ...prev,
        [zone]: { ...currentCard, attachedCards: newMaterials },
        graveyard: [...prev.graveyard, detached],
      };
    });
  }, [cardActionsModal]);

  const handleZoneViewerAction = useCallback((action: string, card: GameCard, index: number) => {
    const zone = viewerModal.zone;
    if (!zone) return;

    if (action === 'toField') {
      const result = reviveCardFromPile(fieldState, zone as PileZone, card.instanceId);
      if (!result.moved) {
        toast.error('Não há uma zona compatível livre. A carta permaneceu no lugar.');
        return;
      }
      setFieldState(result.state);
      setViewerModal({ open: false, zone: null });
      return;
    }

    setFieldState(prev => {
      const newState = { ...prev };
      const sourceArray = [...(prev[zone as keyof FieldState] as GameCard[])];
      sourceArray.splice(index, 1);
      newState[zone as keyof FieldState] = sourceArray as any;

      // Use the updated sourceArray if moving within the same zone (deck)
      const currentDeck = zone === 'deck' ? sourceArray : prev.deck;

      switch (action) {
        case 'toHand':
          newState.hand = [...prev.hand, { ...card, isFaceDown: false }];
          // Cards taken from the deck are revealed temporarily. No auto-shuffle.
          if (zone === 'deck' || zone === 'extraDeck' || zone === 'sideDeck') {
            revealHandCard(card.instanceId);
          }
          break;

        case 'toGY':
          newState.graveyard = zone === 'graveyard' ? sourceArray : [...prev.graveyard, card];
          break;
        case 'toBanished':
          newState.banished = zone === 'banished' ? sourceArray : [...prev.banished, card];
          break;
        case 'toTop':
          newState.deck = [card, ...currentDeck];
          break;
        case 'toBottom':
          newState.deck = [...currentDeck, card];
          break;
        case 'toField': {
          const occupiedZones = ['monster1', 'monster2', 'monster3', 'monster4', 'monster5', 'spell1', 'spell2', 'spell3', 'spell4', 'spell5', 'extraMonster1', 'extraMonster2', 'fieldSpell'].filter(z => prev[z as keyof FieldState] !== null);
          const result = findPriorityZone(card, zone as CardSourceZone, occupiedZones as FieldZoneType[]);
          if (result.zone) {
            (newState as any)[result.zone] = { 
              ...card, 
              isFaceDown: result.faceDown, 
              position: result.faceDown ? 'attack' : 'attack' 
            };
          }
          break;
        }
      }

      return newState;
    });
  }, [viewerModal.zone, revealHandCard, fieldState]);

  const handleSmartCardAction = useCallback((action: SmartCardAction) => {
    const context = cardContextMenu;
    if (!context) return;
    const { card, source, zone } = context;

    if (action === 'fieldActions' && source === 'field' && zone) {
      setCardActionsModal({ open: true, card, zone });
      setCardContextMenu(null);
      return;
    }
    if (action === 'details') {
      setSelectedEffectCard(card);
      setEffectModalOpen(true);
      setCardContextMenu(null);
      return;
    }
    if (action === 'reveal' && source === 'hand') {
      revealHandCard(card.instanceId);
      setCardContextMenu(null);
      return;
    }
    if (source === 'pile' && zone) {
      const actionMap: Partial<Record<SmartCardAction, string>> = {
        graveyard: 'toGY', banish: 'toBanished', hand: 'toHand', topDeck: 'toTop', bottomDeck: 'toBottom', invoke: 'toField',
      };
      if (action === 'banishDown') {
        setFieldState(prev => ({
          ...prev,
          [zone]: (prev[zone as PileZone] as GameCard[]).filter(item => item.instanceId !== card.instanceId),
          banished: [...prev.banished.filter(item => item.instanceId !== card.instanceId), { ...card, isFaceDown: true }],
        }));
      } else if (actionMap[action]) {
        handleZoneViewerAction(actionMap[action], card, context.index ?? 0);
      }
      setCardContextMenu(null);
      return;
    }

    setFieldState(prev => {
      if (source === 'field' && zone) {
        const fieldZone = zone as SingleFieldZone;
        if (action === 'addCounter' || action === 'removeCounter') {
          const current = prev[fieldZone];
          if (!current) return prev;
          const counters = Math.max(0, (current.counters ?? 0) + (action === 'addCounter' ? 1 : -1));
          return { ...prev, [fieldZone]: { ...current, counters } };
        }
        if (action === 'topDeck') {
          const moved = moveFieldCard(prev, fieldZone, 'deck');
          if (moved === prev) return prev;
          const top = moved.deck[moved.deck.length - 1];
          return { ...moved, deck: [top, ...moved.deck.slice(0, -1)] };
        }
        const destination = action === 'graveyard' ? 'graveyard'
          : action === 'banish' || action === 'banishDown' ? 'banished'
          : action === 'hand' ? 'hand'
          : action === 'bottomDeck' ? 'deck' : null;
        if (!destination) return prev;
        const moved = moveFieldCard(prev, fieldZone, destination);
        if (action === 'banishDown' && moved !== prev) {
          moved.banished = moved.banished.map((item, index) => index === moved.banished.length - 1 ? { ...item, isFaceDown: true } : item);
        }
        return moved;
      }

      const current = prev.hand.find(item => item.instanceId === card.instanceId);
      if (!current) return prev;
      const next = { ...prev, hand: prev.hand.filter(item => item.instanceId !== current.instanceId) };
      if (action === 'graveyard') next.graveyard = [...next.graveyard, { ...current, isFaceDown: false }];
      else if (action === 'banish' || action === 'banishDown') next.banished = [...next.banished, { ...current, isFaceDown: action === 'banishDown' }];
      else if (action === 'topDeck') next.deck = [{ ...current, isFaceDown: false }, ...next.deck];
      else if (action === 'bottomDeck') next.deck = [...next.deck, { ...current, isFaceDown: false }];
      else return prev;
      return next;
    });
    clearSmartClick();
    setCardContextMenu(null);
  }, [cardContextMenu, clearSmartClick, handleZoneViewerAction, revealHandCard]);

  // Calculate total cards
  const totalMainDeck = deck.reduce((acc, c) => acc + c.quantity, 0);
  const totalExtraDeck = extraDeck.reduce((acc, c) => acc + c.quantity, 0);
  const hasDeck = totalMainDeck > 0 || totalExtraDeck > 0;

  const renderMobileArenaContent = () => {
    if (!hasDeck) {
      return (
        <div className="h-full min-h-0 flex flex-col items-center justify-center p-4 gap-3 bg-background">
          <BookOpen className="h-9 w-9 text-muted-foreground" />
          <Button onClick={onLoadDeck} className="gap-2 min-h-[44px]">
            <Upload className="h-4 w-4" />
            Importar Deck
          </Button>
        </div>
      );
    }

    const handColumns = Math.max(fieldState.hand.length, 1);

    return (
      <div className="h-full min-h-0 overflow-hidden bg-background flex flex-col gap-1 p-1">
        <div className="h-8 shrink-0 flex items-center gap-1 rounded-md bg-muted/40 border border-border/60 px-1">
          <Badge variant="outline" className="h-6 px-1.5 text-[10px] tabular-nums">
            D {fieldState.deck.length}
          </Badge>
          <Badge variant="outline" className="h-6 px-1.5 text-[10px] tabular-nums">
            E {fieldState.extraDeck.length}
          </Badge>
          <Badge variant="outline" className="h-6 px-1.5 text-[10px] tabular-nums">
            M {fieldState.hand.length}
          </Badge>
          <div className="ml-auto flex items-center gap-1">
            <ArenaEquipmentButton />
          </div>
        </div>

        {showSearch && (
          <div className="h-8 shrink-0 flex gap-1">
            <Input
              placeholder="Nome da carta"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchCardInDeck(searchQuery)}
              className="h-8 text-xs"
            />
            <Button
              size="icon"
              className="h-8 w-8 shrink-0"
              onClick={() => searchCardInDeck(searchQuery)}
              title="Buscar"
            >
              <Search className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden">
          <DuelFieldBoard
            fieldState={fieldState}
            onZoneClick={handleZoneClick}
            shufflingDeck={isShuffling}

            onCardClick={handleCardOnFieldClick}
            onCardContextMenu={(card, zone, e) => setCardContextMenu({ card, source: 'field', zone, x: e.clientX, y: e.clientY })}
            selectedCardIds={[...selectedMaterialIds, ...(smartSelection ? [smartSelection.card.instanceId] : [])]}
            onZoneContextMenu={(zone, e) => zone === 'deck' && setDeckContextMenu({ x: e.clientX, y: e.clientY })}
            onCardDrop={handleCardDrop}
            isFullscreen={false}
            playmatUrl={equippedPlaymatUrl}
            sleeveUrl={equippedSleeveUrl}
            tcgType={tcgType}
            mobileCompact
          />
        </div>

        <div
          data-field-zone="hand"
          className={cn(
            "h-[62px] shrink-0 rounded-md border border-green-500/30 bg-green-500/10 p-1 overflow-hidden",
            mobileDrag && "ring-2 ring-primary/50"
          )}
          onDragOver={(e) => {
            e.preventDefault();
            e.currentTarget.classList.add('border-primary', 'bg-primary/10');
          }}
          onDragLeave={(e) => {
            e.currentTarget.classList.remove('border-primary', 'bg-primary/10');
          }}
          onDrop={(e) => {
            e.currentTarget.classList.remove('border-primary', 'bg-primary/10');
            handleHandDrop(e);
          }}
        >
          <div
            className="grid h-full items-center gap-0.5"
            style={{ gridTemplateColumns: `repeat(${handColumns}, minmax(0, 1fr))` }}
          >
            {fieldState.hand.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[10px] text-muted-foreground">
                Mão vazia
              </div>
            ) : fieldState.hand.map((card) => (
              <button
                key={card.instanceId}
                type="button"
                className={cn(
                  "relative h-full min-w-0 touch-none rounded-sm focus:outline-none focus:ring-2 focus:ring-primary",
                  mobileDrag?.card.instanceId === card.instanceId && "opacity-40"
                )}
                draggable={false}
                onClick={() => handleHandCardClick(card)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setCardContextMenu({ card, source: 'hand', x: e.clientX, y: e.clientY });
                }}
                title={card.name}
              >
                <img
                  src={card.card_images?.[0]?.image_url_small}
                  alt={card.name}
                  className="h-full max-h-[54px] w-full object-contain rounded-sm shadow-sm"
                  draggable={false}
                />
              </button>
            ))}
          </div>
        </div>

        <p className="shrink-0 text-center text-[10px] text-muted-foreground">
          Toque na carta e depois na zona. Ações do Deck ficam no próprio monte.
        </p>
      </div>
    );
  };

  if (!isOpen) return null;

  const isMobileArenaEmbedded = embedded && mobileArenaMode;

  const containerClasses = isMobileArenaEmbedded
    ? "absolute inset-0 z-10 bg-card flex flex-col overflow-hidden"
    : embedded
    ? "absolute inset-x-0 bottom-0 top-16 z-10 bg-card flex flex-col"
    : isFullscreen
    ? "fixed inset-4 z-50 bg-card/98 backdrop-blur-md border border-border rounded-xl shadow-2xl flex flex-col"
    : cn(
        "fixed z-40 bg-card/95 backdrop-blur-sm border border-border rounded-lg shadow-2xl transition-all duration-300",
        isMinimized 
          ? "w-12 h-12" 
          : "w-[420px] sm:w-[500px] max-w-[95vw] h-[700px] max-h-[90vh]",
        isDragging && "cursor-grabbing"
      );

  const containerStyle = embedded ? undefined : (isFullscreen 
    ? {} 
    : isMinimized 
      ? { left: position.x, top: position.y } 
      : { left: position.x, top: position.y });

  return (
    <>
      {mobileDrag && (
        <div
          className="fixed z-[80] pointer-events-none -translate-x-1/2 -translate-y-1/2 drop-shadow-2xl"
          style={{ left: mobileDrag.x, top: mobileDrag.y }}
          aria-hidden
        >
          <img
            src={mobileDrag.card.card_images?.[0]?.image_url_small}
            alt=""
            className="h-20 w-auto rounded-md border-2 border-primary bg-background"
          />
        </div>
      )}
      <div 
        ref={elementRef}
        className={containerClasses}
        style={containerStyle}
      >
        {isMinimized ? (
          <button
            onClick={() => setIsMinimized(false)}
            className="w-full h-full flex items-center justify-center hover:bg-muted/50 rounded-lg"
          >
            <Layers className="h-6 w-6 text-primary" />
          </button>
        ) : (
          <div className="flex flex-col h-full">
            {/* Draggable Header */}
            {!isMobileArenaEmbedded && (
              <div
                className={cn(
                  "flex items-center justify-between p-2 border-b border-border flex-shrink-0",
                  !isFullscreen && "cursor-grab hover:bg-muted/30"
                )}
                {...(!isFullscreen ? dragHandlers : {})}
              >
                <div className="flex items-center gap-2">
                  {!isFullscreen && <Move className="h-3 w-3 text-muted-foreground" />}
                  <Layers className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm">Arena Digital</span>
                </div>
                <div className="flex items-center gap-1">
                  <ArenaEquipmentButton compact />
                  <Button
                    variant="destructive"
                    size="sm"
                    className="h-6 px-2 text-xs gap-1"
                    onClick={onClose}
                  >
                    <X className="h-3 w-3" />
                    Fechar Arena
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => setIsFullscreen(!isFullscreen)}
                    title={isFullscreen ? "Sair da Tela Cheia" : "Tela Cheia"}
                  >
                    {isFullscreen ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
                  </Button>
                  {!isFullscreen && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => setIsMinimized(true)}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
            )}

            {(smartSelection || selectedMaterialIds.length > 0) && (
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-primary/30 bg-primary/10 p-2">
                <span className="text-xs">
                  {smartSelection?.source === 'extraDeck'
                    ? `Invocar ${smartSelection.card.name}: clique na zona de destino`
                    : selectedMaterialIds.length > 0
                      ? `${selectedMaterialIds.length} matérias selecionadas: abra o Extra Deck`
                      : `${smartSelection?.card.name}: clique na zona de destino`}
                </span>
                <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={clearSmartClick}>Cancelar</Button>
              </div>
            )}

            {isPendulum(fieldState.spell1 || { type: '' } as GameCard) && isPendulum(fieldState.spell5 || { type: '' } as GameCard) && (
              <Button size="sm" variant="ghost" className="h-7 shrink-0 text-xs" onClick={() => { setPendulumIds([]); setPendulumOpen(true); }}>Invocação Pêndulo</Button>
            )}
            {/* Attach mode banner */}
            {attachMode && (
              <div className="bg-blue-500/20 border-b border-blue-500 p-2 flex items-center justify-between flex-shrink-0">
                <span className="text-xs text-blue-600">
                  Anexar "{attachMode.cardToAttach?.name}" como material - clique em um monstro XYZ
                </span>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-5 px-2 text-xs"
                  onClick={() => setAttachMode(null)}
                >
                  Cancelar
                </Button>
              </div>
            )}

            {isMobileArenaEmbedded ? (
              renderMobileArenaContent()
            ) : !hasDeck ? (
              <div className="flex-1 flex flex-col items-center justify-center p-4 gap-4">
                <BookOpen className="h-12 w-12 text-muted-foreground" />
                <p className="text-sm text-muted-foreground text-center">
                  Nenhum deck carregado. Importe um deck para usar durante o duelo.
                </p>
                <Button onClick={onLoadDeck} className="gap-2">
                  <Upload className="h-4 w-4" />
                  Importar Deck (.ydk)
                </Button>
              </div>
            ) : (
              <ScrollArea className="flex-1">
                <div className="p-2 space-y-2">
                  {/* Deck Controls */}
                  <div className="flex items-center justify-between gap-1 flex-wrap p-2 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-1 flex-wrap">
                      <Badge variant="outline" className="text-xs">
                        Deck: {fieldState.deck.length}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        Extra: {fieldState.extraDeck.length}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        Mão: {fieldState.hand.length}
                      </Badge>
                      {fieldState.sideDeck.length > 0 && (
                        <Badge variant="outline" className="text-xs">
                          Side: {fieldState.sideDeck.length}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {fieldState.sideDeck.length > 0 && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => setShowSideSwap(true)}
                          title="Trocar Side Deck"
                        >
                          <ArrowLeftRight className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Search */}
                  {showSearch && (
                    <div className="flex gap-1">
                      <Input
                        placeholder="Nome da carta..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && searchCardInDeck(searchQuery)}
                        className="h-7 text-xs"
                      />
                      <Button 
                        size="sm" 
                        className="h-7 px-2"
                        onClick={() => searchCardInDeck(searchQuery)}
                      >
                        <Search className="h-3 w-3" />
                      </Button>
                    </div>
                  )}

                  <p className="text-center text-[11px] text-muted-foreground">
                    Smart Click: selecione uma carta e clique na zona. Botão direito abre mais ações.
                  </p>

                  {/* Hand Zone - Droppable */}
                  <div 
                    className="border rounded-lg p-2 bg-muted/20 transition-colors"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.currentTarget.classList.add('border-primary', 'bg-primary/10');
                    }}
                    onDragLeave={(e) => {
                      e.currentTarget.classList.remove('border-primary', 'bg-primary/10');
                    }}
                    onDrop={(e) => {
                      e.currentTarget.classList.remove('border-primary', 'bg-primary/10');
                      handleHandDrop(e);
                    }}
                  >
                    <div className="flex items-center gap-1 mb-2">
                      <Hand className="h-3 w-3 text-green-500" />
                      <span className="text-xs font-medium">Mão</span>
                      <span className="text-[9px] text-muted-foreground ml-1">(clique para selecionar)</span>
                      <Badge variant="secondary" className="text-[10px] h-4 px-1 ml-auto">
                        {fieldState.hand.length}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-1 min-h-[60px]">
                      {fieldState.hand.map((card) => (
                        <div
                          key={card.instanceId}
                          data-testid="arena-hand-card"
                          className={cn(
                            "relative group cursor-pointer rounded-sm",
                            smartSelection?.card.instanceId === card.instanceId && "ring-2 ring-primary"
                          )}
                          draggable={false}
                          onClick={() => handleHandCardClick(card)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setCardContextMenu({ card, source: 'hand', x: e.clientX, y: e.clientY });
                          }}
                        >
                          <div className="absolute top-0 left-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                            <GripVertical className="h-3 w-3 text-white drop-shadow-lg" />
                          </div>
                          <img
                            src={card.card_images?.[0]?.image_url_small}
                            alt={card.name}
                            className="h-16 sm:h-20 w-auto rounded-sm shadow-sm hover:shadow-lg transition-all hover:scale-105"
                            title={card.name}
                          />
                        </div>
                      ))}
                      {fieldState.hand.length === 0 && (
                        <p className="text-xs text-muted-foreground w-full text-center py-4">
                          Compre pelo menu do Deck ou traga cartas de outras zonas
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Field Board */}
                  <DuelFieldBoard
                    fieldState={fieldState}
                    onZoneClick={handleZoneClick}
                    shufflingDeck={isShuffling}

                    onCardClick={handleCardOnFieldClick}
                    onCardContextMenu={(card, zone, e) => setCardContextMenu({ card, source: 'field', zone, x: e.clientX, y: e.clientY })}
                    selectedCardIds={[...selectedMaterialIds, ...(smartSelection ? [smartSelection.card.instanceId] : [])]}
                    onZoneContextMenu={(zone, e) => zone === 'deck' && setDeckContextMenu({ x: e.clientX, y: e.clientY })}
                    onCardDrop={handleCardDrop}
                    isFullscreen={isFullscreen}
                    playmatUrl={equippedPlaymatUrl}
                    sleeveUrl={equippedSleeveUrl}
                    tcgType={tcgType}
                  />
                </div>
              </ScrollArea>
            )}
          </div>
        )}
      </div>

      <SmartPlacementModal
        open={!!smartPlacementZone && !!smartSelection}
        card={smartSelection?.source === 'hand' || smartSelection?.source === 'extraDeck' ? smartSelection.card : null}
        source={smartSelection?.source === 'hand' || smartSelection?.source === 'extraDeck' ? smartSelection.source : null}
        zone={smartPlacementZone}
        onClose={() => setSmartPlacementZone(null)}
        onPlace={handleSmartPlacement}
      />

      {/* Placement Modal */}
      <ZonePlacementModal
        open={placementModal.open}
        onClose={() => setPlacementModal({ open: false, card: null })}
        card={placementModal.card}
        onPlaceCard={handlePlaceCard}
        occupiedZones={getOccupiedZones()}
      />

      <Dialog open={pendulumOpen} onOpenChange={setPendulumOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Invocação Pêndulo</DialogTitle><DialogDescription>Selecione monstros da mão e Pêndulos virados para cima do Extra Deck. A arena é manual: confirme as escalas e regras.</DialogDescription></DialogHeader>
          <div className="grid max-h-64 gap-2 overflow-y-auto">
            {[...fieldState.hand.filter(isMonster), ...fieldState.extraDeck.filter(c => isPendulum(c) && c.isFaceDown === false)].map(c => (
              <Button key={c.instanceId} variant={pendulumIds.includes(c.instanceId) ? 'default' : 'outline'} aria-pressed={pendulumIds.includes(c.instanceId)} onClick={() => setPendulumIds(ids => ids.includes(c.instanceId) ? ids.filter(id => id !== c.instanceId) : [...ids, c.instanceId])}>{c.name}</Button>
            ))}
          </div>
          <Button disabled={!pendulumIds.length} onClick={() => {
            const next = resolvePendulumSummon(fieldState, pendulumIds);
            if (next === fieldState) { toast.error('Não há zonas livres suficientes. Nenhuma carta foi movida.'); return; }
            setFieldState(next); setPendulumOpen(false); clearSmartClick();
          }}>Invocar selecionados</Button>
        </DialogContent>
      </Dialog>
      {/* Zone Viewer Modal */}
      <ZoneViewerModal
        open={viewerModal.open}
        onClose={() => setViewerModal({ open: false, zone: null })}
        zone={viewerModal.zone}
        cards={
          viewerModal.zone 
            ? (fieldState[viewerModal.zone as keyof FieldState] as GameCard[]) || []
            : []
        }
        onCardClick={(card, idx) => {
          if (viewerModal.zone === 'extraDeck' && selectedMaterialIds.length > 0) {
            setSmartSelection({ card, source: 'extraDeck', materialIds: selectedMaterialIds });
            setViewerModal({ open: false, zone: null });
            toast.success('Agora clique na Zona de Monstro de destino.');
            return;
          }
          if (viewerModal.zone === 'extraDeck') {
            setSmartSelection({ card, source: 'extraDeck', materialIds: [] });
            setViewerModal({ open: false, zone: null });
            return;
          }
          if (viewerModal.zone === 'graveyard' || viewerModal.zone === 'banished') {
            setCardContextMenu({ card, source: 'pile', zone: viewerModal.zone, index: idx, x: window.innerWidth / 2 - 110, y: window.innerHeight / 2 - 150 });
            return;
          }
          handleZoneViewerAction('toHand', card, idx);
        }}
        onCardContextMenu={(card, idx, e) => {
          if (!viewerModal.zone) return;
          e.preventDefault();
          setCardContextMenu({ card, source: 'pile', zone: viewerModal.zone as FieldZoneType, index: idx, x: e.clientX, y: e.clientY });
        }}
        onAddToHand={(card, idx) => handleZoneViewerAction('toHand', card, idx)}
        onSendToGY={(card, idx) => handleZoneViewerAction('toGY', card, idx)}
        onSendToBanished={(card, idx) => handleZoneViewerAction('toBanished', card, idx)}
        onReturnToTop={viewerModal.zone === 'deck' ? (card, idx) => handleZoneViewerAction('toTop', card, idx) : undefined}
        onReturnToBottom={viewerModal.zone === 'deck' ? (card, idx) => handleZoneViewerAction('toBottom', card, idx) : undefined}
        onShuffle={viewerModal.zone === 'deck' ? shuffleDeck : undefined}
        onDraw={drawCard}
        onInvokeToField={(card, idx) => handleZoneViewerAction('toField', card, idx)}
        hasXYZMonster={hasXYZOnField()}
        onAttachAsMaterial={(card, idx) => {
          if (attachMode) {
            // We already know the target XYZ monster zone - attach directly
            setFieldState(prev => {
              const targetZone = attachMode.targetZone;
              const currentTarget = prev[targetZone as keyof FieldState];
              if (!currentTarget || Array.isArray(currentTarget)) return prev;
              
              const isTargetXYZ = (currentTarget as GameCard).type?.includes('XYZ');
              if (!isTargetXYZ) return prev;

              const newGraveyard = prev.graveyard.filter(c => c.instanceId !== card.instanceId);
              const updatedTarget: GameCard = {
                ...(currentTarget as GameCard),
                attachedCards: [...((currentTarget as GameCard).attachedCards || []), card]
              };
              return { ...prev, [targetZone]: updatedTarget, graveyard: newGraveyard } as FieldState;
            });
            setAttachMode(null);
            setViewerModal({ open: false, zone: null });
          } else {
            // Generic attach mode - user will need to click XYZ monster next
            setAttachMode({ targetZone: 'monster1' as FieldZoneType, cardToAttach: card });
            setViewerModal({ open: false, zone: null });
          }
        }}
        isDeck={viewerModal.zone === 'deck'}
      />

      {/* Field Card Actions Modal */}
      <FieldCardActionsModal
        open={cardActionsModal.open}
        onClose={() => setCardActionsModal({ open: false, card: null, zone: null })}
        card={cardActionsModal.card}
        zone={cardActionsModal.zone}
        onFlipFaceUp={() => handleFieldCardAction('flipUp')}
        onFlipFaceDown={() => handleFieldCardAction('flipDown')}
        onTogglePosition={() => handleFieldCardAction('togglePosition')}
        onSendToGraveyard={() => handleFieldCardAction('toGraveyard')}
        onSendToBanished={() => handleFieldCardAction('toBanished')}
        onReturnToHand={() => handleFieldCardAction('toHand')}
        onReturnToTopOfDeck={() => handleFieldCardAction('toTopDeck')}
        onReturnToBottomOfDeck={() => handleFieldCardAction('toBottomDeck')}
        onShuffleIntoDeck={() => handleFieldCardAction('shuffleIntoDeck')}
        onReturnToExtraDeck={() => handleFieldCardAction('toExtraDeck')}
        onAttachMaterial={() => {
          if (cardActionsModal.zone && cardActionsModal.card) {
            setAttachMode({ targetZone: cardActionsModal.zone, cardToAttach: cardActionsModal.card });
            setCardActionsModal({ open: false, card: null, zone: null });
            setViewerModal({ open: true, zone: 'graveyard' });
          }
        }}
        onDetachMaterial={handleDetachMaterial}
        isExtraDeckCard={cardActionsModal.card ? isExtraDeckCardType(cardActionsModal.card.type) : false}
      />

      {/* Card Effect Modal for hand/field/opponent previews */}
      <CardEffectModal
        open={!!effectModalOpen}
        onClose={() => setEffectModalOpen(false)}
        card={selectedEffectCard}
        showPlaceButton={selectedEffectCard && fieldState.hand.some(c => c.instanceId === selectedEffectCard.instanceId)}
        showRevealButton={!!selectedEffectCard && fieldState.hand.some(c => c.instanceId === selectedEffectCard.instanceId)}
        isRevealed={!!selectedEffectCard && revealedHandIds.includes(selectedEffectCard.instanceId)}
        onRevealCard={() => {
          if (selectedEffectCard) revealHandCard(selectedEffectCard.instanceId);
        }}
        onPlaceCard={() => {
          if (selectedEffectCard) {
            setPlacementModal({ open: true, card: selectedEffectCard });
            setEffectModalOpen(false);
          }
        }}
      />


      {cardContextMenu && (
        <SmartCardContextMenu
          {...cardContextMenu}
          source={cardContextMenu.source}
          onAction={handleSmartCardAction}
          onClose={() => setCardContextMenu(null)}
        />
      )}

      {deckContextMenu && (
        <div
          className="fixed z-[100] w-48 rounded-lg border border-border bg-card p-1.5 shadow-xl"
          style={{ left: deckContextMenu.x, top: deckContextMenu.y }}
          onMouseLeave={() => setDeckContextMenu(null)}
        >
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => { drawCard(); setDeckContextMenu(null); }}>Comprar 1 carta</Button>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => { isRushDuel ? drawUpToFive() : drawMultiple(5); setDeckContextMenu(null); }}>
            {isRushDuel ? 'Comprar até 5' : 'Comprar 5 cartas'}
          </Button>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => { shuffleDeck(); setDeckContextMenu(null); }}>Embaralhar Deck</Button>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => { setViewerModal({ open: true, zone: 'deck' }); setDeckContextMenu(null); }}>Visualizar Deck</Button>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => { setShowSearch(true); setDeckContextMenu(null); }}>Buscar no Deck</Button>
        </div>
      )}

      {/* Side Deck Swap Modal */}
      <SideDeckSwapModal
        open={showSideSwap}
        onClose={() => setShowSideSwap(false)}
        mainDeck={fieldState.deck}
        extraDeck={fieldState.extraDeck}
        sideDeck={fieldState.sideDeck}
        onSwapComplete={(newMainDeck, newExtraDeck, newSideDeck) => {
          setFieldState(prev => ({
            ...prev,
            deck: shuffleArray(newMainDeck),
            extraDeck: newExtraDeck,
            sideDeck: newSideDeck,
          }));
        }}
      />
    </>
  );
};
