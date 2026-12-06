// "Picked for you" on the home page. Hidden for first-time visitors, so the
// curated home page stays as the owner built it until there is history to use.
import React, { useMemo } from 'react';
import { useStore } from '@/app/context/StoreContext';
import ProductCard from '@/shared/components/ProductCard';
import { SectionHeading } from '@/shared/components/ui';
import { useI18n } from '@/shared/lib/i18n';
import { forYou, readEvents } from '@/shared/lib/recommend';

const ForYouShelf: React.FC<{ limit?: number }> = ({ limit = 8 }) => {
  const { liveProducts } = useStore();
  const { t } = useI18n();
  const picks = useMemo(() => {
    const ev = readEvents();
    return ev.length && liveProducts.length > limit ? forYou(liveProducts, limit, ev) : [];
  }, [liveProducts, limit]);

  if (picks.length < 2) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <SectionHeading title={t('rec.forYou')} subtitle={t('rec.forYouSub')} />
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
        {picks.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </section>
  );
};

export default ForYouShelf;
