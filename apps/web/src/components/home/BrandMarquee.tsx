import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { Brand } from '@/lib/types';
import { cn } from '@/lib/format';

const MIN_CHIPS = 10;

function BrandRow({ brands, clone }: Readonly<{ brands: { key: string; brand: Brand; repeat: boolean }[]; clone?: boolean }>) {
  return (
    <ul className={cn('flex shrink-0 gap-3 pr-3', clone && 'motion-reduce:hidden')} aria-hidden={clone}>
      {brands.map(({ key, brand, repeat }) => (
        <li key={key} aria-hidden={repeat || undefined}>
          <Link
            href={`/thuong-hieu/${brand.slug}`}
            tabIndex={clone || repeat ? -1 : undefined}
            className="flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink/70 transition-colors hover:border-brand-300 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-400"
          >
            {brand.name}
            {brand.origin && <span className="text-xs font-normal text-muted">{brand.origin}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Endless strip of partner brands; pauses on hover/focus. The second row is a visual clone that closes the loop. */
export async function BrandMarquee({ brands }: Readonly<{ brands: Brand[] }>) {
  const t = await getTranslations('home');
  // Few brands would leave a gap in the loop, so the list is repeated until it is wide enough.
  const rounds = Math.ceil(MIN_CHIPS / brands.length);
  const chips = Array.from({ length: rounds }, (_, round) => brands.map((brand) => ({ key: `${round}-${brand.slug}`, brand, repeat: round > 0 }))).flat();
  return (
    <section aria-label={t('brands')} className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div className="flex w-max animate-marquee focus-within:[animation-play-state:paused] hover:[animation-play-state:paused]">
        <BrandRow brands={chips} />
        <BrandRow brands={chips} clone />
      </div>
    </section>
  );
}
