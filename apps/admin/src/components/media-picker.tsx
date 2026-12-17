'use client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ImagePlus, Trash2, Upload } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Permission } from '@b2b/shared';
import { api, errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/format';
import type { MediaAsset, Paginated } from '@/lib/types';
import { Button, ConfirmDialog, Dialog, EmptyState, Input, LoadingBlock, Pagination, Tabs } from './ui';

/** Media library dialog: pick existing uploads, upload new images or paste an URL. */
export function MediaPicker({ open, onClose, onSelect, multiple }: Readonly<{ open: boolean; onClose: () => void; onSelect: (urls: string[]) => void; multiple?: boolean }>) {
  const { can } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'library' | 'url'>('library');
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState<string[]>([]);
  const [url, setUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [toDelete, setToDelete] = useState<MediaAsset | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { data, isLoading } = useQuery({ queryKey: ['media', page], queryFn: () => api<Paginated<MediaAsset>>('/admin/media', { query: { page, pageSize: 24 } }), enabled: open });

  const toggle = (u: string) =>
    setPicked((p) => {
      if (p.includes(u)) return p.filter((x) => x !== u);
      return multiple ? [...p, u] : [u];
    });
  const finish = (urls: string[]) => {
    onSelect(urls);
    setPicked([]);
    setUrl('');
    onClose();
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    const uploaded: string[] = [];
    for (const f of Array.from(files)) {
      const fd = new FormData();
      fd.append('file', f);
      try {
        const a = await api<MediaAsset>('/admin/media', { method: 'POST', body: fd });
        uploaded.push(a.url);
      } catch (e) {
        toast.error(`${f.name}: ${errorMessage(e)}`);
      }
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
    if (uploaded.length) {
      toast.success(`Đã tải lên ${uploaded.length} ảnh`);
      setPage(1);
      await qc.invalidateQueries({ queryKey: ['media'] });
      setPicked((p) => (multiple ? [...p, ...uploaded] : [uploaded[0]!]));
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    try {
      await api(`/admin/media/${toDelete.id}`, { method: 'DELETE' });
      toast.success('Đã xoá ảnh khỏi thư viện');
      setPicked((p) => p.filter((x) => x !== toDelete.url));
      await qc.invalidateQueries({ queryKey: ['media'] });
    } catch (e) {
      toast.error(errorMessage(e));
    }
    setToDelete(null);
  };


  let content: ReactNode;
  if (tab === 'url') {
    content = (
      <div className="space-y-3">
        <Input placeholder="https://..." value={url} onChange={(e) => setUrl(e.target.value)} />
        {/^https?:\/\/.+/.test(url) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Xem trước" className="max-h-60 rounded-lg border border-line object-contain" />
        )}
      </div>
    );
  } else if (isLoading) content = <LoadingBlock />;
  else if (data?.items.length) {
    content = (
      <>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {data.items.map((m) => {
            const on = picked.includes(m.url);
            return (
              <div key={m.id} className="group relative">
                <button
                  type="button"
                  onClick={() => toggle(m.url)}
                  aria-pressed={on}
                  className={cn('block aspect-square w-full overflow-hidden rounded-lg border-2 bg-surface', on ? 'border-brand-500 ring-2 ring-brand-200' : 'border-transparent hover:border-brand-200')}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.alt ?? ''} loading="lazy" className="h-full w-full object-cover" />
                </button>
                {on && (
                  <span className="pointer-events-none absolute top-1.5 left-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
                {can(Permission.MediaWrite) && (
                  <button type="button" aria-label="Xoá ảnh" onClick={() => setToDelete(m)} className="absolute top-1.5 right-1.5 hidden rounded-md bg-white/90 p-1 text-red-600 shadow group-hover:block focus:block">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <p className="mt-1 truncate text-[10px] text-muted" title={m.alt ?? ''}>
                  {m.width}×{m.height} · {Math.round(m.size / 1024)} KB
                </p>
              </div>
            );
          })}
        </div>
        <Pagination className="mt-3 border-0 px-0" page={data.page} totalPages={data.totalPages} total={data.total} onChange={setPage} />
      </>
    );
  } else content = <EmptyState icon={<ImagePlus className="h-5 w-5" />} title="Thư viện trống" description="Tải ảnh đầu tiên lên để sử dụng." />;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      title="Thư viện ảnh"
      description="Ảnh tải lên được tự động nén và chuyển sang WEBP."
      footer={
        tab === 'library' ? (
          <>
            <span className="mr-auto self-center text-xs text-muted">{picked.length ? `Đã chọn ${picked.length} ảnh` : 'Bấm vào ảnh để chọn'}</span>
            <Button variant="outline" onClick={onClose}>
              Huỷ
            </Button>
            <Button disabled={!picked.length} onClick={() => finish(picked)}>
              Chọn ảnh
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={onClose}>
              Huỷ
            </Button>
            <Button disabled={!/^https?:\/\/.+/.test(url)} onClick={() => finish([url.trim()])}>
              Dùng URL này
            </Button>
          </>
        )
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Tabs value={tab} onChange={setTab} items={[{ value: 'library', label: 'Thư viện' }, { value: 'url', label: 'Dán URL' }]} />
        {tab === 'library' && can(Permission.MediaWrite) && (
          <>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple={multiple} className="hidden" onChange={(e) => upload(e.target.files)} />
            <Button size="sm" variant="secondary" loading={uploading} onClick={() => fileRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" /> Tải ảnh lên
            </Button>
          </>
        )}
      </div>
      {content}
      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        danger
        title="Xoá ảnh khỏi thư viện?"
        message="Ảnh sẽ bị xoá khỏi kho lưu trữ. Những nơi đang dùng URL này sẽ không hiển thị được ảnh."
        confirmText="Xoá ảnh"
      />
    </Dialog>
  );
}

/** Single image field with preview + picker. */
export function ImageField({ value, onChange }: Readonly<{ value: string | null | undefined; onChange: (url: string | null) => void }>) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-surface">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <ImagePlus className="h-5 w-5 text-muted" />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
          {value ? 'Đổi ảnh' : 'Chọn ảnh'}
        </Button>
        {value && (
          <Button size="sm" variant="ghost" onClick={() => onChange(null)}>
            Bỏ ảnh
          </Button>
        )}
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={(u) => onChange(u[0] ?? null)} />
    </div>
  );
}
