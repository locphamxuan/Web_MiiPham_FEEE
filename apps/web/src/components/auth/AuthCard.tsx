import { Sparkles } from 'lucide-react';

export function AuthCard({ title, description, children, footer }: { title: string; description?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="container-page flex justify-center pt-10 sm:pt-16">
      <div className="w-full max-w-md">
        <div className="rounded-[1.75rem] border border-line bg-white p-6 shadow-xl shadow-brand-900/5 sm:p-8">
          <span className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-gradient-to-br from-brand-300 to-brand-600 text-white">
            <Sparkles className="size-6" aria-hidden />
          </span>
          <h1 className="text-center text-2xl font-bold text-ink">{title}</h1>
          {description && <p className="mt-2 text-center text-sm text-muted">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
      </div>
    </div>
  );
}
