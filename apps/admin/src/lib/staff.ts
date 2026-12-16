'use client';
import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { Permission } from '@b2b/shared';
import { api } from './api';
import { useAuth } from './auth';
import type { Staff } from './types';

/** Staff list (needs staff.manage) – used to show names in timelines / audit logs and RFQ assignment. */
export function useStaffList() {
  const { can } = useAuth();
  return useQuery({ queryKey: ['staff'], queryFn: () => api<Staff[]>('/admin/staff'), enabled: can(Permission.StaffManage), staleTime: 5 * 60_000 });
}

export function useActorName() {
  const { me } = useAuth();
  const { data } = useStaffList();
  return useCallback(
    (id: string | null, type: string) => {
      if (type === 'CUSTOMER') return 'Khách hàng';
      if (type === 'SYSTEM') return 'Hệ thống';
      if (!id) return 'Nhân viên';
      if (id === me.id) return me.fullName;
      return data?.find((s) => s.id === id)?.fullName ?? 'Nhân viên';
    },
    [data, me],
  );
}
