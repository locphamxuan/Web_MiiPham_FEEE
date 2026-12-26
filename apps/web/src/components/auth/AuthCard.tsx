import { Aurora, XqMark } from '@b2b/ui';

export function AuthCard({ title, description, children, footer }: Readonly<{ title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode }>) {
  return (
    <div className="container-page pt-6 sm:pt-8">
      <div className="relative isolate flex justify-center overflow-hidden rounded-[1.75rem] bg-brand-900 px-4 py-12 sm:py-20">
        <Aurora />
        <div className="w-full max-w-md animate-rise">
          <div className="rounded-2xl bg-white p-6 shadow-2xl shadow-brand-950/40 sm:p-8">
            <XqMark className="mx-auto mb-5 size-11 text-brand-700" />
            <h1 className="text-balance text-center text-2xl font-bold text-ink">{title}</h1>
            {description && <p className="mt-2 text-pretty text-center text-sm text-muted">{description}</p>}
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-6 text-center text-sm text-brand-100 [&_a]:text-white [&_a]:underline">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
