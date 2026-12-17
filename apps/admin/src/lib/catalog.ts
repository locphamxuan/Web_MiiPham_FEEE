'use client';
import { useQuery } from '@tanstack/react-query';
import { Permission } from '@b2b/shared';
import { api } from './api';
import { useAuth } from './auth';
import type { Brand, Category } from './types';

export function useCategories() {
  const { can } = useAuth();
  return useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/admin/categories'), enabled: can(Permission.CatalogRead), staleTime: 60_000 });
}

export function useBrands() {
  const { can } = useAuth();
  return useQuery({ queryKey: ['brands'], queryFn: () => api<Brand[]>('/admin/brands'), enabled: can(Permission.CatalogRead), staleTime: 60_000 });
}

export type TreeNode = Category & { depth: number; children: TreeNode[] };

/** Builds the category tree (orphans whose parent was deleted become roots). */
export function buildTree(list: Category[]): TreeNode[] {
  const nodes = new Map<string, TreeNode>(list.map((c) => [c.id, { ...c, depth: 0, children: [] }]));
  const roots: TreeNode[] = [];
  for (const n of nodes.values()) {
    const parent = n.parentId ? nodes.get(n.parentId) : undefined;
    if (parent) parent.children.push(n);
    else roots.push(n);
  }
  const setDepth = (ns: TreeNode[], d: number) => {
    for (const n of ns) {
      n.depth = d;
      setDepth(n.children, d + 1);
    }
  };
  setDepth(roots, 0);
  return roots;
}

/** Depth-first flattened tree, for <select> options with indentation. */
export function flattenTree(list: Category[]): TreeNode[] {
  const out: TreeNode[] = [];
  const walk = (ns: TreeNode[]) => {
    for (const n of ns) {
      out.push(n);
      walk(n.children);
    }
  };
  walk(buildTree(list));
  return out;
}

export const indentLabel = (n: { name: string; depth: number }) => {
  const marker = n.depth ? '└ ' : '';
  return `${'\u00A0\u00A0\u00A0'.repeat(n.depth)}${marker}${n.name}`;
};

/** Empty strings → null for nullable API fields. */
export const nullify = (v: string | null | undefined) => (v == null || v.trim() === '' ? null : v.trim());
