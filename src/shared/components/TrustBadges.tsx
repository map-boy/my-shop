// Pay on delivery, "don't like it, don't pay" and the exchange window.
// Driven by settings.trust, so the owner can change the area or the number of
// days without a deploy, and every product page shows the same promise.
import React from 'react';
import { Banknote, HandHeart, RefreshCw } from 'lucide-react';
import { useStore } from '@/app/context/StoreContext';
import { useI18n } from '@/shared/lib/i18n';
import { cn } from '@/shared/lib/utils';

export interface TrustItem {
  key: 'cod' | 'guarantee' | 'exchange';
  title: string;
  hint: string;
}

/** The promises that are switched on, already translated. Empty when trust is disabled. */
export function useTrustItems(): TrustItem[] {
  const { settings } = useStore();
  const { t } = useI18n();
  const tr = settings.trust;
  if (!tr?.enabled) return [];
  const out: TrustItem[] = [];
  const area = tr.codArea.trim();
  if (area && settings.payments.cod) {
    out.push({ key: 'cod', title: t('trust.cod', { area }), hint: t('trust.codHint') });
  }
  if (tr.guarantee) {
    out.push({ key: 'guarantee', title: t('trust.guarantee'), hint: t('trust.guaranteeHint') });
  }
  const n = Math.max(0, Math.round(Number(tr.exchangeDays) || 0));
  if (n > 0) {
    out.push({ key: 'exchange', title: t('trust.exchange', { n }), hint: t('trust.exchangeHint', { n }) });
  }
  return out;
}

const ICONS = { cod: Banknote, guarantee: HandHeart, exchange: RefreshCw } as const;

const TrustBadges: React.FC<{ className?: string; compact?: boolean }> = ({ className, compact }) => {
  const items = useTrustItems();
  const { t } = useI18n();
  if (!items.length) return null;

  return (
    <section
      aria-label={t('trust.promise')}
      className={cn('rounded-brand border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5', className)}
    >
      <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-800">{t('trust.promise')}</p>
      <ul className={cn('grid gap-3', !compact && 'sm:grid-cols-3')}>
        {items.map((it) => {
          const Icon = ICONS[it.key];
          return (
            <li key={it.key} className="flex items-start gap-3">
              <Icon size={20} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden />
              <span>
                <strong className="block text-sm font-bold text-emerald-950">{it.title}</strong>
                {!compact && <span className="mt-0.5 block text-xs leading-relaxed text-emerald-900/80">{it.hint}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default TrustBadges;
