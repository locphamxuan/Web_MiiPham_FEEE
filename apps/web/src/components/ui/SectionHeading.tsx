import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Reveal } from '@b2b/ui';
import { Eyebrow } from '@/components/ui/Eyebrow';

export function SectionHeading({ title, eyebrow, href, linkLabel }: Readonly<{ title: string; eyebrow?: string; href?: string; linkLabel?: string }>) {
  return (
    <Reveal className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
        <h2 className="text-xl font-bold tracking-tight text-ink sm:text-[1.7rem]">{title}</h2>
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-white px-3.5 py-1.5 text-sm font-medium text-brand-700 transition-colors hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
        >
          {linkLabel}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </Reveal>
  );
}
