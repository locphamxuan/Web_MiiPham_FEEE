import { ShieldAlert } from 'lucide-react';
import type { Permission } from '@b2b/shared';
import { useAuth } from '@/lib/auth';
import { Card, EmptyState } from './ui';

/** Page-level permission guard (the API enforces permissions too). */
export function RequirePerm({ perm, children }: Readonly<{ perm: Permission | Permission[]; children: React.ReactNode }>) {
  const { can } = useAuth();
  const perms = Array.isArray(perm) ? perm : [perm];
  if (can(...perms)) return <>{children}</>;
  return (
    <Card>
      <EmptyState icon={<ShieldAlert className="h-5 w-5" />} title="Bạn không có quyền truy cập trang này" description="Liên hệ chủ doanh nghiệp để được cấp quyền phù hợp." />
    </Card>
  );
}
