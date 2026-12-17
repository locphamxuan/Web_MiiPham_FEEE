import { StatusChip, type ChipTone } from '@b2b/ui';

type Tone = Exclude<ChipTone, 'orange'>;

export function Badge({ tone = 'brand', dot = true, className, children }: Readonly<{ tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }>) {
  return (
    <StatusChip tone={tone} dot={dot} className={className ? `text-xs ${className}` : 'text-xs'}>
      {children}
    </StatusChip>
  );
}

export type { Tone as BadgeTone };
