import type { Card } from '../engine/deck';
import { SUIT_SYMBOL } from '../engine/deck';
import { cn } from './ui';

interface PlayingCardProps {
  card: Card;
  size?: 'sm' | 'md';
  suggested?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

export function PlayingCard({
  card,
  size = 'md',
  suggested = false,
  dimmed = false,
  selected = false,
  onClick,
  className,
}: PlayingCardProps) {
  const isRed =
    !card.isJoker && (card.suit === 'hearts' || card.suit === 'diamonds');
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={cn(
        'relative flex shrink-0 select-none flex-col items-start justify-between rounded-lg border p-1.5 text-left shadow-[0_1px_3px_rgba(0,0,0,0.12)] transition-all',
        size === 'md' ? 'h-[74px] w-[52px]' : 'h-[58px] w-[42px]',
        card.isJoker ? 'border-accent/30 bg-accent-soft' : 'border-hairline bg-surface',
        isRed ? 'text-danger' : 'text-ink',
        dimmed && 'opacity-35 grayscale',
        suggested && 'ring-2 ring-danger ring-offset-1 ring-offset-bg',
        selected && 'ring-2 ring-accent ring-offset-1 ring-offset-bg',
        onClick && 'active:scale-95',
        className,
      )}
    >
      <span
        className={cn(
          'font-semibold leading-none',
          size === 'md' ? 'text-[13px]' : 'text-[11px]',
        )}
      >
        {card.isJoker ? '✶' : card.rank}
      </span>
      <span
        className={cn(
          'self-center leading-none',
          size === 'md' ? 'text-[22px]' : 'text-[16px]',
        )}
      >
        {card.isJoker ? 'JOKER' : SUIT_SYMBOL[card.suit as keyof typeof SUIT_SYMBOL]}
      </span>
      {!card.isJoker && (
        <span
          className={cn(
            'self-end font-semibold leading-none opacity-60',
            size === 'md' ? 'text-[11px]' : 'text-[9px]',
          )}
        >
          {SUIT_SYMBOL[card.suit as keyof typeof SUIT_SYMBOL]}
        </span>
      )}
      {card.isJoker && <span className="self-end text-[8px] font-semibold opacity-50">JKR</span>}
    </button>
  );
}
