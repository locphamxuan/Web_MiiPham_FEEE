import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { POST_TOPIC_LABEL } from '@b2b/shared';
import type { PostSummary } from '@/lib/types';
import { Img } from '@/components/ui/Img';
import { formatDate } from '@/lib/format';

type PostCardProps = Readonly<{
  post: PostSummary;
  /** Heading level: h2 on the news index (cards are the page's sections), h3 inside a home section. */
  as?: 'h2' | 'h3';
  /** "Đọc tiếp" label; when given the excerpt is shown too. */
  readMore?: string;
  sizes: string;
}>;

export function PostCard({ post, as: Heading = 'h3', readMore, sizes }: PostCardProps) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-[translate,box-shadow] duration-300 ease-soft hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/[0.07]">
      <div className="sheen aspect-[16/9] bg-brand-50">
        {post.coverUrl && <Img src={post.coverUrl} alt="" fill sizes={sizes} className="object-cover transition-transform duration-500 group-hover:scale-105" />}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          {post.topic && <span className="rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-700">{POST_TOPIC_LABEL[post.topic]}</span>}
          <time dateTime={post.publishedAt ?? undefined} className="tabular-nums">
            {formatDate(post.publishedAt)}
          </time>
        </p>
        <Heading className="mt-1.5 line-clamp-2 font-semibold leading-snug text-ink group-hover:text-brand-700">
          <Link
            href={`/tin-tuc/${post.slug}`}
            className="after:absolute after:inset-0 after:rounded-card focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand-400"
          >
            {post.title}
          </Link>
        </Heading>
        {readMore && (
          <>
            {post.excerpt && <p className="mt-2 line-clamp-3 text-sm text-muted">{post.excerpt}</p>}
            <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-medium text-brand-700" aria-hidden>
              {readMore}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </>
        )}
      </div>
    </article>
  );
}
