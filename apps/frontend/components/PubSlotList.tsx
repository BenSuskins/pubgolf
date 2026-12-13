'use client';

import { Pub } from '@/lib/types';

interface PubSlotListProps {
  pubs: Pub[];
  onRemove: (index: number) => void;
}

export default function PubSlotList({ pubs, onRemove }: PubSlotListProps) {
  return (
    <div className="space-y-2">
      <h3 className="eyebrow text-[var(--color-text-secondary)]">Selected pubs</h3>
      <ul className="rounded-[18px] bg-[#1b2c21] overflow-hidden" aria-label="Selected pubs">
        {pubs.map((pub, index) => {
          const isLastFilled = index === pubs.length - 1;

          return (
            <li
              key={index}
              className={`flex items-center gap-3 px-3.5 py-3 ${
                index > 0 ? 'border-t border-[var(--color-border)]/50' : ''
              }`}
            >
              <span
                className="stop-number w-8 shrink-0"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <span className="flex-1 min-w-0 wrap-anywhere text-sm font-semibold text-[var(--color-text)]">
                {pub.name}
              </span>
              {isLastFilled && (
                <button
                  type="button"
                  onClick={() => onRemove(index)}
                  className="flex-shrink-0 min-h-11 px-2.5 py-1.5 text-xs font-bold text-[var(--color-error)] hover:bg-[var(--color-danger-surface)] rounded-lg transition-colors"
                  aria-label={`Remove ${pub.name}`}
                >
                  Remove
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
