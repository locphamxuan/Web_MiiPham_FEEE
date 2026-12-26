import Link from 'next/link';
import { Card } from '@/components/ui';
import { formatNumber } from '@/lib/format';
import { CountUp } from './count-up';

const TONES = { pink: 'bg-brand-50 text-brand-600', amber: 'bg-amber-50 text-amber-600', sky: 'bg-sky-50 text-sky-600', emerald: 'bg-emerald-50 text-emerald-600' };

type KpiProps = Readonly<{
  icon: React.ElementType;
  label: string;
  value: number;
  format?: (n: number) => string;
  hint?: string;
  href?: string;
  tone?: keyof typeof TONES;
  /** Takes two columns of the grid. */
  wide?: boolean;
  /** Position in the row – staggers the entrance. */
  index?: number;
}>;

export function Kpi({ icon: Icon, label, value, format = formatNumber, hint, href, tone = 'pink', wide, index = 0 }: KpiProps) {
  const body = (
    <Card className="group h-full p-4 transition-[translate,box-shadow] duration-300 ease-soft hover:-translate-y-1 hover:shadow-lg hover:shadow-brand-900/10">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-[rotate,scale] duration-300 ease-spring group-hover:scale-110 group-hover:-rotate-6 ${TONES[tone]}`}>
          <Icon className="h-4.5 w-4.5" />
        </span>
      </div>
      <p className="mt-2 text-lg font-semibold tracking-tight wrap-anywhere tabular-nums sm:text-xl">
        <CountUp value={value} format={format} />
      </p>
      {hint && <p className="mt-0.5 text-[11px] text-muted">{hint}</p>}
    </Card>
  );
  return (
    <div className={wide ? 'col-span-2 animate-rise' : 'animate-rise'} style={{ animationDelay: `${index * 70}ms` }}>
      {href ? (
        <Link href={href} className="block h-full rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
          {body}
        </Link>
      ) : (
        body
      )}
    </div>
  );
}
