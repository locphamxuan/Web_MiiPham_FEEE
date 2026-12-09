'use client';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ProductEditor } from '../_components/product-editor';

export default function NewProductPage() {
  return (
    <RequirePerm perm={[Permission.CatalogWrite, Permission.PricingWrite]}>
      <ProductEditor />
    </RequirePerm>
  );
}
