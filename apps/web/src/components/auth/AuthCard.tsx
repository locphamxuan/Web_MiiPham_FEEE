import { XqMark } from '@/components/brand/XqMark';

export function AuthCard({ title, description, children, footer }: { title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="container-page flex justify-center pt-10 sm:pt-16">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-sm sm:p-8">
          <XqMark className="mx-auto mb-5 size-11 text-brand-700" />
          <h1 className="text-balance text-center text-2xl font-bold text-ink">{title}</h1>
          {description && <p className="mt-2 text-pretty text-center text-sm text-muted">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
      </div>
    </div>
  );
}
