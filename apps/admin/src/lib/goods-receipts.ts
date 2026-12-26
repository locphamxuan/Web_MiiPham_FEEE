'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { GoodsReceiptSummary } from './types';

export const RECEIPTS_KEY = ['goods-receipts'] as const;
const LISTS = [[...RECEIPTS_KEY, 'list'], [...RECEIPTS_KEY, 'summary']];
/** Queries to refresh after a change. The edit form's own query is left out: it must not reload under the user. */
export const RECEIPT_VIEWS = { lists: LISTS, all: [...LISTS, [...RECEIPTS_KEY, 'detail']] };
/** Feedback goes back and forth between two people, so open screens refresh on their own. */
export const RECEIPTS_REFRESH_MS = 20_000;

const DAY = 86_400_000;
const NEAR_EXPIRY_DAYS = 180;

export function useReceiptSummary(enabled = true) {
  return useQuery({
    queryKey: [...RECEIPTS_KEY, 'summary'],
    queryFn: () => api<GoodsReceiptSummary>('/admin/goods-receipts/summary'),
    enabled,
    refetchInterval: RECEIPTS_REFRESH_MS,
  });
}

/** Colour of an expiry date: red once expired, amber when less than six months remain. */
export function expiryClass(date: string | null): string | undefined {
  if (!date) return undefined;
  const days = (new Date(date).getTime() - Date.now()) / DAY;
  if (days <= 0) return 'font-medium text-red-600';
  return days < NEAR_EXPIRY_DAYS ? 'font-medium text-amber-700' : undefined;
}
