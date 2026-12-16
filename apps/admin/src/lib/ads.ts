'use client';
import { useQuery } from '@tanstack/react-query';
import type { AdCampaignStatus } from '@b2b/shared';
import { api } from './api';
import type { AdAccount, AdMetrics } from './types';

export const AD_ACCOUNTS_KEY = ['ad-accounts'];
/** Everything that can change after a campaign mutation. */
export const ADS_INVALIDATE = [['ad-campaigns'], ['ad-campaign'], ['ad-accounts'], ['ad-history']];

/** Content can only be edited before it runs (mirrors the API). */
export const AD_EDITABLE: AdCampaignStatus[] = ['DRAFT', 'AI_GENERATED', 'IN_REVIEW', 'REJECTED', 'FAILED'];
export const AD_MAX_DAYS = 90;
export const DAY_MS = 86_400_000;

export const GENDER_LABEL: Record<'ALL' | 'MALE' | 'FEMALE', string> = { ALL: 'Tất cả', MALE: 'Nam', FEMALE: 'Nữ' };

export function useAdAccounts() {
  return useQuery({ queryKey: AD_ACCOUNTS_KEY, queryFn: () => api<AdAccount[]>('/admin/ads/accounts') });
}

/** Number of (started) days the campaign runs – used for the "total budget" display. */
export function campaignDays(startAt: string | Date, endAt: string | Date) {
  const ms = new Date(endAt).getTime() - new Date(startAt).getTime();
  return Number.isFinite(ms) && ms > 0 ? Math.ceil(ms / DAY_MS) : 0;
}

/** Meta returns CTR as a percentage (1.5 = 1.5%). */
export const formatCtr = (m: AdMetrics | null | undefined) => (m?.ctr == null ? '—' : `${m.ctr.toFixed(2)}%`);
