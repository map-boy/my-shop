// Group order, welcome-back / invited-by-a-friend banner and the invite link,
// shown under the buy buttons on the product page.
import React from 'react';
import { Gift, Users } from 'lucide-react';
import { useStore } from '@/app/context/StoreContext';
import { useToast } from '@/app/context/ToastContext';
import { useI18n } from '@/shared/lib/i18n';
import { applicableOffers, markOrdered, myInviteCode, type OfferHit } from '@/shared/lib/offers';
import type { Product } from '@/shared/lib/types';

export function useOfferLabel() {
  const { t } = useI18n();
  return (h: OfferHit) =>
    h.kind === 'group' ? t('offer.groupLabel') : h.kind === 'repeat' ? t('offer.repeatLabel') : t('offer.friendLabel', { code: h.code ?? '' });
}

const OffersBox: React.FC<{ product: Product; productUrl: string; waNumber: string; extra?: string }> = ({
  product, productUrl, waNumber, extra = '',
}) => {
  const { settings, money } = useStore();
  const toast = useToast();
  const { t } = useI18n();
  const o = settings.offers;
  if (!o) return null;

  // Shopper-specific banner (repeat or friend). Group needs qty, so it is handled below.
  const personal = applicableOffers(o, 0)[0];
  const group = o.group.enabled && o.group.percent > 0 ? o.group : null;
  const n = Math.max(2, group?.minItems ?? 0);

  const groupHref =
    group && waNumber
      ? `https://wa.me/${waNumber}?text=${encodeURIComponent(
          t('offer.groupMsg', { n, percent: group.percent, name: product.name, price: money(product.price) }) +
            '\n' + productUrl + extra + '\n\n' + t('offer.groupFields'),
        )}`
      : '';

  const invite = async () => {
    const url = `${productUrl}?f=${encodeURIComponent(myInviteCode())}`;
    const text = t('offer.inviteText', { store: settings.storeName, percent: o.referral.percent });
    try {
      if (navigator.share) await navigator.share({ title: product.name, text, url });
      else {
        await navigator.clipboard.writeText(text + ' ' + url);
        toast.success(t('offer.copied'));
      }
    } catch { /* cancelled */ }
  };

  if (!personal && !groupHref && !o.referral.enabled) return null;

  return (
    <div className="mt-6 space-y-3">
      {personal && (
        <p className="flex items-center gap-2 rounded-xl bg-accent/15 px-4 py-3 text-sm font-semibold text-ink-900">
          <Gift size={17} className="shrink-0 text-accent" />
          {personal.kind === 'repeat'
            ? t('offer.repeat', { percent: personal.percent })
            : t('offer.friend', { percent: personal.percent })}
        </p>
      )}

      {groupHref && (
        <div className="rounded-brand border border-ink-200 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-ink-900">
            <Users size={17} className="shrink-0 text-accent" />
            {t('offer.group', { percent: group!.percent, n })}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-500">{t('offer.groupHint', { percent: group!.percent, n })}</p>
          <a
            href={groupHref}
            target="_blank"
            rel="noreferrer"
            onClickCapture={markOrdered}
            className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-[#128C7E] underline-offset-4 hover:underline"
          >
            {t('offer.groupBtn')} →
          </a>
        </div>
      )}

      {o.referral.enabled && o.referral.percent > 0 && (
        <button
          type="button"
          onClick={invite}
          className="w-full rounded-brand border border-dashed border-ink-300 p-4 text-left transition hover:border-ink-900"
        >
          <span className="flex items-center gap-2 text-sm font-bold text-ink-900">
            <Gift size={17} className="shrink-0 text-accent" /> {t('offer.invite')}
          </span>
          <span className="mt-1 block text-xs leading-relaxed text-ink-500">
            {t('offer.inviteHint', { percent: o.referral.percent, code: myInviteCode() })}
          </span>
        </button>
      )}
    </div>
  );
};

export default OffersBox;
