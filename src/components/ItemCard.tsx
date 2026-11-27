import { useState } from 'react';
import { ImageOff, MapPin } from 'lucide-react';
import type { LostFoundItem } from '../types/portal';

interface ItemCardProps {
  item: LostFoundItem;
  onSelect: (item: LostFoundItem) => void;
}

const STATUS_META: Record<
  LostFoundItem['status'],
  { label: string; colorClass: string }
> = {
  open: { label: 'Open', colorClass: 'text-slate-700' },
  claim_pending: { label: 'Claim Pending', colorClass: 'text-amber-700' },
  resolved: { label: 'Resolved', colorClass: 'text-emerald-700' },
};

export function ItemCard({ item, onSelect }: ItemCardProps) {
  const [imageError, setImageError] = useState(false);
  const statusInfo = STATUS_META[item.status];
  const hasValidImage = Boolean(item.imageUrl) && !imageError;

  return (
    <article className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-colors duration-150 hover:border-slate-300">
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-700"
      >
        <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden relative">
          {hasValidImage ? (
            <img
              src={item.imageUrl!}
              alt={`${item.type === 'found' ? 'Found' : 'Lost'} item: ${item.title}`}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="w-full h-full object-cover transition-transform duration-200 hover:scale-[1.02]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-4 text-center bg-slate-100 text-slate-500">
              <ImageOff className="w-6 h-6 text-slate-400" />
              <span className="text-xs font-medium text-slate-600 line-clamp-1">
                {item.title}
              </span>
            </div>
          )}
        </div>
      </button>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs">
            <span
              className={`font-semibold ${
                item.type === 'found' ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {item.type === 'found' ? 'Found' : 'Lost'}
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-slate-600">{item.category}</span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-slate-500">
              {item.referenceCode}
            </span>
          </div>

          <h3 className="text-base font-semibold text-slate-900 leading-snug">
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="text-left hover:text-blue-700 transition-colors focus-visible:outline-none focus-visible:underline"
            >
              {item.title}
            </button>
          </h3>

          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{item.location}</span>
            </span>
            <span className="font-mono tabular-nums shrink-0">
              {item.dateOccurred}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="text-xs flex items-center gap-2">
              <span className={`font-medium ${statusInfo.colorClass}`}>
                {statusInfo.label}
              </span>
              {typeof item.claimCount === 'number' && item.claimCount > 0 && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {item.claimCount} {item.claimCount === 1 ? 'claim' : 'claims'}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelect(item)}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              {item.status === 'resolved' ? 'View Record' : 'Inspect & Claim'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
