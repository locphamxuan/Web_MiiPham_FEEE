import { Skeleton } from '@/components/ui/Spinner';

export default function Loading() {
  return (
    <div className="container-page pt-6" aria-busy="true">
      <Skeleton className="mb-6 h-8 w-64" />
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <Skeleton className="hidden h-96 lg:block" />
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="aspect-[3/4]" />
          ))}
        </div>
      </div>
    </div>
  );
}
