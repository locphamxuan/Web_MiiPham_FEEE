'use client';
import { AppShell } from '@/components/app-shell';
import { Spinner } from '@/components/ui';
import { AuthGate } from '@/lib/auth';

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <AuthGate
      fallback={
        <div className="grid min-h-screen place-items-center">
          <Spinner className="h-7 w-7" />
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </AuthGate>
  );
}
