import type { StatusHistory } from '@/lib/types';
import { formatDate } from '@/lib/format';
import { statusLabel } from './ui';

type Kind = Parameters<typeof statusLabel>[0];

const ACTOR_LABEL: Partial<Record<string, string>> = { STAFF: 'Nhân viên', CUSTOMER: 'Khách hàng' };

export function StatusTimeline({ history, kind, actorName }: Readonly<{ history: StatusHistory[]; kind: Kind; actorName?: (id: string | null, type: string) => string | undefined }>) {
  if (!history.length) return <p className="text-sm text-muted">Chưa có lịch sử trạng thái.</p>;
  return (
    <ol className="relative space-y-4 border-l border-brand-100 pl-5">
      {history.map((h, i) => (
        <li key={h.id} className="relative">
          <span className={`absolute top-1 -left-[26px] h-3 w-3 rounded-full ring-4 ring-white ${i === history.length - 1 ? 'bg-brand-500' : 'bg-brand-200'}`} />
          <p className="text-sm font-medium">
            {h.fromStatus ? `${statusLabel(kind, h.fromStatus)} → ` : ''}
            {statusLabel(kind, h.toStatus)}
          </p>
          <p className="text-xs text-muted">
            {formatDate(h.createdAt, true)} · {actorName?.(h.actorId, h.actorType) ?? ACTOR_LABEL[h.actorType] ?? 'Hệ thống'}
          </p>
          {h.note && <p className="mt-0.5 text-xs text-ink/80">{h.note}</p>}
        </li>
      ))}
    </ol>
  );
}
