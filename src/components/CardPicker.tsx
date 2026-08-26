import { Check } from 'lucide-react';
import { RANKS, SUITS, SUIT_CODE, SUIT_SYMBOL, cardIdParts, descriptorCardId } from '../engine/deck';
import { cn } from './ui';

interface CardPickerProps {
  mode: 'multi' | 'single';
  selectedIds: string[];
  onSetCount?: (descriptor: string, count: number) => void;
  onPick?: (id: string | null) => void;
  showJokers?: boolean;
}

function descriptorCounts(selectedIds: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const id of selectedIds) {
    const { descriptor } = cardIdParts(id);
    counts.set(descriptor, (counts.get(descriptor) ?? 0) + 1);
  }
  return counts;
}

export function CardPicker({
  mode,
  selectedIds,
  onSetCount,
  onPick,
  showJokers = false,
}: CardPickerProps) {
  const counts = descriptorCounts(selectedIds);

  const cellState = (descriptor: string): number =>
    mode === 'multi' ? (counts.get(descriptor) ?? 0) : selectedIds.includes(descriptorCardId(descriptor, 1)) ? 1 : 0;

  const handleTap = (descriptor: string) => {
    if (mode === 'multi') {
      const max = descriptor === 'JOKER' ? 4 : 2;
      const next = ((counts.get(descriptor) ?? 0) + 1) % (max + 1);
      onSetCount?.(descriptor, next);
    } else {
      const id = descriptorCardId(descriptor, 1);
      onPick?.(selectedIds.includes(id) ? null : id);
    }
  };

  return (
    <div className="select-none">
      <div className="flex items-end gap-1">
        <span className="w-8 shrink-0 pb-1 text-[12px] font-medium text-muted">Rang</span>
        {SUITS.map((suit) => (
          <span
            key={suit}
            className={cn(
              'flex-1 pb-1 text-center text-[13px] font-semibold',
              suit === 'hearts' || suit === 'diamonds' ? 'text-danger' : 'text-ink',
            )}
          >
            {SUIT_SYMBOL[suit]}
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-1">
        {RANKS.map((rank) => (
          <div key={rank} className="flex items-center gap-1">
            <span className="w-8 shrink-0 text-center text-[15px] font-semibold tabular-nums text-muted">
              {rank}
            </span>
            {SUITS.map((suit) => {
              const descriptor = `${SUIT_CODE[suit]}${rank}`;
              const count = cellState(descriptor);
              const content =
                mode === 'single' && count > 0
                  ? <Check size={16} className="mx-auto" />
                  : count === 0
                    ? ''
                    : count === 1
                      ? '×1'
                      : '×2';
              return (
                <button
                  key={suit}
                  type="button"
                  aria-label={`${rank} ${suit}`}
                  onClick={() => handleTap(descriptor)}
                  className={cn(
                    'h-11 flex-1 rounded-lg border text-[15px] font-bold transition-colors active:scale-95',
                    count === 0 && 'border-hairline bg-surface',
                    count === 1 && 'border-accent bg-accent-soft text-accent',
                    count >= 2 && 'border-accent bg-accent text-white',
                  )}
                >
                  {content}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {showJokers && (
        <div className="mt-4">
          <p className="mb-1 px-1 text-[13px] font-medium text-muted">Jokers</p>
          <div className="flex gap-2">
            {[1, 2, 3, 4].map((copy) => {
              const descriptor = 'JOKER';
              const selected = cellState(descriptor) >= copy;
              return (
                <button
                  key={copy}
                  type="button"
                  aria-label={`Joker ${copy}`}
                  onClick={() => handleTap(descriptor)}
                  className={cn(
                    'h-11 flex-1 rounded-lg border text-[15px] font-bold transition-colors active:scale-95',
                    selected
                      ? 'border-accent bg-accent text-white'
                      : 'border-hairline bg-surface text-muted',
                  )}
                >
                  ✶
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
