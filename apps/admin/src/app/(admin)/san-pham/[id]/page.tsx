'use client';
import { useParams } from 'next/navigation';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { ProductEditor } from '../_components/product-editor';

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RequirePerm perm={Permission.CatalogRead}>
      <ProductEditor id={id} />
    </RequirePerm>
  );
}
