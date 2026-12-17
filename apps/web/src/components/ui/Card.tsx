import { cn } from '@/lib/format';

export function Card({ className, children, as: Tag = 'div' }: Readonly<{ className?: string; children: React.ReactNode; as?: 'div' | 'section' | 'aside' | 'article' }>) {
  return <Tag className={cn('rounded-card border border-line bg-white p-5 shadow-[0_1px_2px_rgba(43,29,36,0.04)] sm:p-6', className)}>{children}</Tag>;
}

export function CardTitle({ children, className }: Readonly<{ children: React.ReactNode; className?: string }>) {
  return <h2 className={cn('mb-4 text-base font-semibold text-ink', className)}>{children}</h2>;
}
