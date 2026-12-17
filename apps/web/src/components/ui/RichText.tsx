import { cn } from '@/lib/format';

/** Renders HTML that the API already sanitized (cleanHtml / sanitize-html on write). */
export function RichText({ html, className }: Readonly<{ html: string; className?: string }>) {
  return <div className={cn('rich-text', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
