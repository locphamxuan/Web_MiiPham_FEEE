import type { Metadata } from 'next';
import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';
import { DeleteAccountCard } from '@/components/account/DeleteAccountCard';

export const metadata: Metadata = { title: 'Bảo mật tài khoản' };

export default function ChangePasswordPage() {
  return (
    <div className="space-y-8">
      <ChangePasswordForm />
      <DeleteAccountCard />
    </div>
  );
}
