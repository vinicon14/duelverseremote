import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { 
  Layers, 
  Flame, 
  Ban, 
  Sparkles, 
  Eye,
  EyeOff,
  RotateCw,
  Link2
} from 'lucide-react';
import { Shield, Swords } from 'lucide-react';

// Card back image for face-down cards
const CARD_BACK_URL = 'https://images.ygoprodeck.com/images/cards/back_high.jpg';

export interface GameCard {
  id: number;
  name: string;
  type: string;
  desc: string;
  atk?: number;
  def?: number;
  level?: number;
  race: string;
  attribute?: string;
  card_images?: {
    id: number;
    image_url: string;
    image_url_small: string;
    image_url_cropped: string;
  }[];
  instanceId: string;
  isFaceDown?: boolean;
  attachedCards?: GameCard[];
  position?: 'attack' | 'defense';
  counters?: number;
}

export type FieldZoneType = 
  | 'monster1' | 'monster2' | 'monster3' | 'monster4' | 'monster5'
  | 'spell1' | 'spell2' | 'spell3' | 'spell4' | 'spell5'
  | 'extraMonster1' | 'extraMonster2'
  | 'fieldSpell'
  | 'graveyard'
  | 'banished'
  | 'extraDeck'
  | 'deck'
  | 'sideDeck';

export interface FieldState {
  monster1: GameCard | null;
  monster2: GameCard | null;
  monster3: GameCard | null;
  monster4: GameCard | null;
  monster5: GameCard | null;
  spell1: GameCard | null;
  spell2: GameCard | null;
  spell3: GameCard | null;
  spell4: GameCard | null;
  spell5: GameCard | null;
  extraMonster1: GameCard | null;
  extraMonster2: GameCard | null;
  fieldSpell: GameCard | null;
  graveyard: GameCard[];
  banished: GameCard[];
  extraDeck: GameCard[];
  deck: GameCard[];
  sideDeck: GameCard[];
  hand: GameCard[];
}

interface DuelFieldBoardProps {
  fieldState: FieldState;
  onZoneClick: (zone: FieldZoneType) => void;
  onZoneContextMenu?: (zone: FieldZoneType, e: React.MouseEvent) => void;
  /** When true, the deck pile plays a shuffle animation (never reveals card order). */
  shufflingDeck?: boolean;
  onCardClick: (card: GameCard, zone: FieldZoneType) => void;
  onCardContextMenu?: (card: GameCard, zone: FieldZoneType, e: React.MouseEvent) => void;
  selectedCardIds?: string[];
  onCardDrop: (zone: FieldZoneType, card: GameCard) => void;
  isFullscreen?: boolean;
  playmatUrl?: string | null;
  sleeveUrl?: string | null;
  /** When 'rush_duel', renders a 3x3 board (3 monster + 3 spell zones) and hides the Extra Monster Zones (Rush Duel has no Extra Deck / EMZ). */
  tcgType?: string | null;
  mobileCompact?: boolean;
}


// Local state for effect modal will be managed inside component

const ZoneSlot = ({
  zone,
  card,
  label,
  onClick,
  onCardClick,
  onCardContextMenu,
  selected = false,
  onDragOver,
  onDrop,
  className,
  isHorizontal = false,
  sleeveUrl,
  mobileCompact = false,
}: {
  zone: FieldZoneType;
  card: GameCard | null;
  label: string;
  onClick: () => void;
  onCardClick: (card: GameCard) => void;
  onCardContextMenu?: (card: GameCard, zone: FieldZoneType, e: React.MouseEvent) => void;
  selected?: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  className?: string;
  isHorizontal?: boolean;
  sleeveUrl?: string | null;
  mobileCompact?: boolean;
}) => {
  const hasCard = card !== null;
  const isMonsterCard = (type?: string) => {
    const normalized = type?.toLowerCase() || '';
    return normalized.includes('monster') && !normalized.includes('spell') && !normalized.includes('trap');
  };

  const isDefensePos = (pos?: string) => {
    if (!pos) return false;
    return pos.toString().toLowerCase().startsWith('def');
  };

  
  return (
    <div
      data-field-zone={zone}
      data-testid={`arena-zone-${zone}`}
      className={cn(
        "relative border-2 border-dashed border-muted-foreground/30 rounded-md flex items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all",
        mobileCompact
          ? "w-[30px] h-[43px] min-[380px]:w-[34px] min-[380px]:h-[49px]"
          : "w-[44px] h-[64px] sm:w-[52px] sm:h-[76px] md:w-[60px] md:h-[88px]",
        hasCard && "border-solid border-primary/20 bg-transparent",
        selected && "border-primary ring-2 ring-primary/70 shadow-lg",
        className
      )}
      onClick={() => hasCard ? onCardClick(card!) : onClick()}
      onContextMenu={hasCard && onCardContextMenu ? (e) => { e.preventDefault(); onCardContextMenu(card, zone, e); } : undefined}
      onDragOver={onDragOver}
      onDrop={onDrop}
      draggable={false}
    >
      {hasCard ? (
        <div 
          key={card.instanceId}
          className={cn(
            "relative w-full h-full arena-card-field-enter transition-transform duration-300 motion-reduce:transition-none",
            isDefensePos(card?.position) && isHorizontal && "rotate-90"
          )}
          style={{
            transformOrigin: 'center center'
          }}
        >
          {/* Face-down indicator */}
          {card.isFaceDown && (
            <div className="absolute top-0.5 right-0.5 z-10">
              <EyeOff className="h-3 w-3 text-red-500 drop-shadow-lg" />
            </div>
          )}
          
          {/* Position indicator */}
          {card.position === 'defense' && (
            <div className="absolute bottom-0.5 left-0.5 z-10">
              <RotateCw className="h-3 w-3 text-blue-400 drop-shadow-lg" />
            </div>
          )}
          
          {/* XYZ materials count */}
          {card.attachedCards && card.attachedCards.length > 0 && (
            <div className="absolute -bottom-1 -right-1 z-10">
              <Badge className="text-[8px] h-4 px-1 bg-yellow-600/90">
                <Link2 className="h-2 w-2 mr-0.5" />
                {card.attachedCards.length}
              </Badge>
            </div>
          )}
          
          {(card.counters ?? 0) > 0 && (
            <Badge className="absolute -top-1 -left-1 z-20 h-4 px-1 text-[8px]">{card.counters}</Badge>
          )}

          {/* ATK/DEF Display for monsters */}
          {isMonsterCard(card.type) && card.atk !== undefined && !card.isFaceDown && (
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 z-20">
              <div className={cn(
                "bg-background/90 border border-border font-bold rounded flex items-center gap-0.5 whitespace-nowrap",
                mobileCompact ? "text-[5px] px-0.5 py-0" : "text-[6px] sm:text-[7px] px-1 py-0.5"
              )}>
                <Swords className="h-2 w-2 text-destructive" />
                <span className="text-destructive">{card.atk}</span>
                <span className="text-muted-foreground">/</span>
                <Shield className="h-2 w-2 text-primary" />
                <span className="text-primary">{card.def ?? '?'}</span>
              </div>
            </div>
          )}
          
          <img
            key={`${card.instanceId}-${card.isFaceDown ? 'down' : 'up'}`}
            src={card.isFaceDown ? (sleeveUrl || CARD_BACK_URL) : card.card_images?.[0]?.image_url_small}
            alt={card.isFaceDown ? 'Face-down card' : card.name}
            className={cn(
              "arena-card-reveal w-full h-full object-cover rounded-md shadow-sm hover:shadow-lg transition-all hover:scale-105 motion-reduce:transition-none motion-reduce:hover:scale-100 cursor-pointer"
            )}
            style={{
              transformOrigin: 'center center'
            }}
            title={card.isFaceDown ? 'Face-down card' : card.name}
          />
        </div>
      ) : (
        <span className={cn("text-muted-foreground/50 text-center px-1", mobileCompact ? "text-[6px]" : "text-[8px] sm:text-[10px]")}>
          {label}
        </span>
      )}
    </div>
  );
};

const PileZone = ({
  zone,
  cards,
  icon: Icon,
  label,
  onClick,
  onContextMenu,
  onDragOver,
  onDrop,
  iconColor,
  sleeveUrl,
  mobileCompact = false,
  isShuffling = false,
}: {
  zone: FieldZoneType;
  cards: GameCard[];
  icon: typeof Layers;
  label: string;
  onClick: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
  iconColor: string;
  sleeveUrl?: string | null;
  mobileCompact?: boolean;
  isShuffling?: boolean;
}) => {
  return (
    <div
      data-field-zone={zone}
      data-testid={`arena-zone-${zone}`}
      className={cn(
        "relative border-2 border-dashed border-muted-foreground/30 rounded-md flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all",
        mobileCompact
          ? "w-[30px] h-[43px] min-[380px]:w-[34px] min-[380px]:h-[49px]"
          : "w-[44px] h-[64px] sm:w-[52px] sm:h-[76px] md:w-[60px] md:h-[88px]",
        cards.length > 0 && "border-solid border-primary/20"
      )}
      onClick={onClick}
      onContextMenu={onContextMenu}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {cards.length > 0 ? (
        <div className="relative w-full h-full">
          {/* Show top card back for deck, or top card for others */}
          {zone === 'deck' ? (
            <>
              <img
                src={sleeveUrl || CARD_BACK_URL}
                alt="Deck"
                className={cn(
                  "w-full h-full object-cover rounded-md shadow-sm",
                  isShuffling && "animate-deck-shuffle"
                )}
              />
              {isShuffling && (
                <>
                  <img
                    src={sleeveUrl || CARD_BACK_URL}
                    alt=""
                    aria-hidden
                    className="absolute inset-0 w-full h-full object-cover rounded-md opacity-80 animate-deck-shuffle-alt"
                  />
                  <span className="absolute inset-0 rounded-md ring-2 ring-primary/70 pointer-events-none" />
                </>
              )}
            </>
          ) : (
            <img
              src={cards[cards.length - 1]?.card_images?.[0]?.image_url_small || CARD_BACK_URL}
              alt={label}
              className="w-full h-full object-cover rounded-md shadow-sm"
            />
          )}
          <Badge className="absolute -top-1 -right-1 text-[10px] h-5 px-1.5 bg-background/90 border border-border text-foreground">
            {cards.length}
          </Badge>
        </div>
      ) : (
        <>
          <Icon className={cn(mobileCompact ? "h-3 w-3 mb-0.5" : "h-4 w-4 mb-1", iconColor)} />
          <span className={cn("text-muted-foreground/50 text-center", mobileCompact ? "text-[6px]" : "text-[8px] sm:text-[10px]")}>
            {label}
          </span>
        </>
      )}
    </div>
  );
};

export const DuelFieldBoard = ({
  fieldState,
  onZoneClick,
  onZoneContextMenu,
  shufflingDeck = false,
  onCardClick,
  onCardContextMenu,
  selectedCardIds = [],
  onCardDrop,

  isFullscreen = false,
  playmatUrl,
  sleeveUrl,
  tcgType,
  mobileCompact = false,
}: DuelFieldBoardProps) => {
  const isRushDuel = tcgType === 'rush_duel';
  // Rush Duel uses a 3x3 board: 3 monster zones + 3 spell/trap zones, no Extra Monster Zones, no Extra Deck.
  const monsterZones = (isRushDuel
    ? (['monster1', 'monster2', 'monster3'] as const)
    : (['monster1', 'monster2', 'monster3', 'monster4', 'monster5'] as const));
  const spellZones = (isRushDuel
    ? (['spell1', 'spell2', 'spell3'] as const)
    : (['spell1', 'spell2', 'spell3', 'spell4', 'spell5'] as const));

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (zone: FieldZoneType) => (e: React.DragEvent) => {
    e.preventDefault();
    const cardData = e.dataTransfer.getData('application/json');
    if (cardData) {
      try {
        const card = JSON.parse(cardData) as GameCard;
        onCardDrop(zone, card);
      } catch (err) {
        console.error('Failed to parse dropped card:', err);
      }
    }
  };

  // Effect modal state
  const handleCardClickLocal = (card: GameCard, zone: FieldZoneType) => {
    try {
      onCardClick(card, zone);
    } catch (err) {
      // ignore
    }
  };

  return (
    <div 
      className={cn(
        "relative w-full rounded-lg border border-border/50 overflow-hidden",
        mobileCompact ? "p-1" : "p-2 sm:p-3",
        !playmatUrl && "bg-gradient-to-b from-cyan-900/40 via-blue-900/30 to-cyan-900/40",
        isFullscreen && "scale-100 origin-top-left"
      )}
      style={{
        backgroundImage: playmatUrl 
          ? `url("${playmatUrl}")` 
          : `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Cpath d='M20 0L40 20 20 40 0 20z' fill='%23ffffff' fill-opacity='0.03'/%3E%3C/svg%3E")`,
        backgroundSize: playmatUrl ? 'cover' : undefined,
        backgroundPosition: playmatUrl ? 'center' : undefined,
        backgroundRepeat: playmatUrl ? 'no-repeat' : undefined,
      }}
    >
      {/* Dark overlay for readability when using playmat */}
      {playmatUrl && (
        <div className="absolute inset-0 bg-black/40 rounded-lg pointer-events-none z-0" />
      )}
      {/* Field Layout */}
      <div className={cn("relative z-10 flex flex-col", mobileCompact ? "gap-1" : "gap-2 sm:gap-3")}>
        
        {/* Extra Monster Zones Row (hidden in Rush Duel — no Extra Deck / EMZ) */}
        {!isRushDuel && (
          <div className={cn("flex justify-center", mobileCompact ? "gap-1" : "gap-1 sm:gap-2")}>
            <div className={cn("flex items-center", mobileCompact ? "gap-10" : "gap-8 sm:gap-16")}>
              <ZoneSlot
                zone="extraMonster1"
                card={fieldState.extraMonster1}
                label="Extra Monster"
                onClick={() => onZoneClick('extraMonster1')}
                onCardClick={(card) => handleCardClickLocal(card, 'extraMonster1')}
                onCardContextMenu={onCardContextMenu}
                selected={selectedCardIds.includes(fieldState.extraMonster1?.instanceId ?? '')}
                onDragOver={handleDragOver}
                onDrop={handleDrop('extraMonster1')}
                className="border-purple-500/30"
                isHorizontal
                sleeveUrl={sleeveUrl}
                mobileCompact={mobileCompact}
              />
              <ZoneSlot
                zone="extraMonster2"
                card={fieldState.extraMonster2}
                label="Extra Monster"
                onClick={() => onZoneClick('extraMonster2')}
                onCardClick={(card) => handleCardClickLocal(card, 'extraMonster2')}
                onCardContextMenu={onCardContextMenu}
                selected={selectedCardIds.includes(fieldState.extraMonster2?.instanceId ?? '')}
                onDragOver={handleDragOver}
                onDrop={handleDrop('extraMonster2')}
                className="border-purple-500/30"
                isHorizontal
                sleeveUrl={sleeveUrl}
                mobileCompact={mobileCompact}
              />
            </div>
          </div>
        )}

        {/* Main Field Row */}
        <div className={cn("flex justify-center items-center", mobileCompact ? "gap-1" : "gap-1 sm:gap-2")}>
          {/* Field Spell Zone (Left) */}
          <ZoneSlot
            zone="fieldSpell"
            card={fieldState.fieldSpell}
            label="Field"
            onClick={() => onZoneClick('fieldSpell')}
            onCardClick={(card) => handleCardClickLocal(card, 'fieldSpell')}
            onCardContextMenu={onCardContextMenu}
            selected={selectedCardIds.includes(fieldState.fieldSpell?.instanceId ?? '')}
            onDragOver={handleDragOver}
            onDrop={handleDrop('fieldSpell')}
            className="border-green-500/30"
            sleeveUrl={sleeveUrl}
            mobileCompact={mobileCompact}
          />

          {/* Monster Zones */}
          <div className={cn("flex", mobileCompact ? "gap-1" : "gap-1 sm:gap-1.5")}>
            {monsterZones.map((zone, idx) => (
              <ZoneSlot
                key={zone}
                zone={zone}
                card={fieldState[zone]}
                label={`M${idx + 1}`}
                onClick={() => onZoneClick(zone)}
                onCardClick={(card) => handleCardClickLocal(card, zone)}
                onCardContextMenu={onCardContextMenu}
                selected={selectedCardIds.includes(fieldState[zone]?.instanceId ?? '')}
                onDragOver={handleDragOver}
                onDrop={handleDrop(zone)}
                className="border-orange-500/30"
                isHorizontal
                sleeveUrl={sleeveUrl}
                mobileCompact={mobileCompact}
              />
            ))}
          </div>

          {/* Graveyard (Right) */}
          <PileZone
            zone="graveyard"
            cards={fieldState.graveyard}
            icon={Flame}
            label="GY"
            onClick={() => onZoneClick('graveyard')}
            onDragOver={handleDragOver}
            onDrop={handleDrop('graveyard')}
            iconColor="text-orange-500"
            mobileCompact={mobileCompact}
          />
        </div>

        {/* Spell/Trap Row */}
        <div className={cn("flex justify-center items-center", mobileCompact ? "gap-1" : "gap-1 sm:gap-2")}>
          {/* Extra Deck (Left) — hidden in Rush Duel */}
          {!isRushDuel ? (
            <PileZone
              zone="extraDeck"
              cards={fieldState.extraDeck}
              icon={Sparkles}
              label="Extra"
              onClick={() => onZoneClick('extraDeck')}
              onDragOver={handleDragOver}
              onDrop={handleDrop('extraDeck')}
              iconColor="text-yellow-500"
              mobileCompact={mobileCompact}
            />
          ) : (
            // Spacer to keep the row centered when extra deck is hidden
            <div className={cn(mobileCompact ? "w-[30px] min-[380px]:w-[34px]" : "w-[44px] sm:w-[52px] md:w-[60px]", "shrink-0")} aria-hidden />
          )}
          {/* Spell/Trap Zones */}
          <div className={cn("flex", mobileCompact ? "gap-1" : "gap-1 sm:gap-1.5")}>
            {spellZones.map((zone, idx) => (
              <ZoneSlot
                key={zone}
                zone={zone}
                card={fieldState[zone]}
                label={`S/T${idx + 1}`}
                onClick={() => onZoneClick(zone)}
                onCardClick={(card) => handleCardClickLocal(card, zone)}
                onCardContextMenu={onCardContextMenu}
                selected={selectedCardIds.includes(fieldState[zone]?.instanceId ?? '')}
                onDragOver={handleDragOver}
                onDrop={handleDrop(zone)}
                className="border-blue-500/30"
                sleeveUrl={sleeveUrl}
                mobileCompact={mobileCompact}
              />
            ))}
          </div>

          {/* Deck (Right) */}
          <PileZone
            zone="deck"
            cards={fieldState.deck}
            icon={Layers}
            label="Deck"
            onClick={() => onZoneClick('deck')}
            onContextMenu={onZoneContextMenu ? (e) => { e.preventDefault(); onZoneContextMenu('deck', e); } : undefined}
            onDragOver={handleDragOver}
            onDrop={handleDrop('deck')}
            iconColor="text-blue-500"
            sleeveUrl={sleeveUrl}
            mobileCompact={mobileCompact}
            isShuffling={shufflingDeck}
          />

        </div>

        {/* Bottom Row: Banished and Side */}
        <div className="flex justify-between items-center">
          {/* Side Deck (Left) */}
          <PileZone
            zone="sideDeck"
            cards={fieldState.sideDeck}
            icon={Layers}
            label="Side"
            onClick={() => onZoneClick('sideDeck')}
            onDragOver={handleDragOver}
            onDrop={handleDrop('sideDeck')}
            iconColor="text-cyan-500"
            mobileCompact={mobileCompact}
          />
          
          {/* Banished (Right) */}
          <PileZone
            zone="banished"
            cards={fieldState.banished}
            icon={Ban}
            label="Banish"
            onClick={() => onZoneClick('banished')}
            onDragOver={handleDragOver}
            onDrop={handleDrop('banished')}
            iconColor="text-purple-500"
            mobileCompact={mobileCompact}
          />
        </div>
      </div>

    </div>
  );
};
