'use client';
import { Bold, Code2, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Quote, RemoveFormatting, Underline } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/format';
import { MediaPicker } from './media-picker';

/**
 * Runs a contentEditable editing command. `execCommand` is the only browser API that edits a
 * contentEditable region while keeping the native undo stack, so it is kept behind this helper.
 */
function runEditingCommand(command: string, value?: string) {
  document.execCommand(command, false, value);
}

/**
 * Lightweight WYSIWYG editor (contentEditable + execCommand) with an HTML source mode.
 * The API sanitises HTML server-side, so the editor only needs to produce reasonable markup.
 */
export function RichTextEditor({ value, onChange, minHeight = 220, placeholder }: Readonly<{ value: string; onChange: (html: string) => void; minHeight?: number; placeholder?: string }>) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<string>('');
  const [source, setSource] = useState(false);
  const [picker, setPicker] = useState(false);
  const saved = useRef<Range | null>(null);

  // Sync external value changes (e.g. AI draft applied) into the editable area.
  useEffect(() => {
    if (!source && ref.current && value !== last.current) {
      ref.current.innerHTML = value || '';
      last.current = value || '';
    }
  }, [value, source]);

  const emit = () => {
    const html = ref.current?.innerHTML ?? '';
    const clean = html === '<br>' ? '' : html;
    last.current = clean;
    onChange(clean);
  };

  const exec = (cmd: string, arg?: string) => {
    ref.current?.focus();
    runEditingCommand(cmd, arg);
    emit();
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel?.rangeCount && ref.current?.contains(sel.anchorNode)) saved.current = sel.getRangeAt(0);
  };
  const restoreSelection = () => {
    const sel = window.getSelection();
    if (saved.current && sel) {
      sel.removeAllRanges();
      sel.addRange(saved.current);
    }
  };

  const tools: { icon: React.ElementType; label: string; run: () => void }[] = [
    { icon: Bold, label: 'In đậm', run: () => exec('bold') },
    { icon: Italic, label: 'In nghiêng', run: () => exec('italic') },
    { icon: Underline, label: 'Gạch chân', run: () => exec('underline') },
    { icon: Heading2, label: 'Tiêu đề 2', run: () => exec('formatBlock', '<h2>') },
    { icon: Heading3, label: 'Tiêu đề 3', run: () => exec('formatBlock', '<h3>') },
    { icon: List, label: 'Danh sách', run: () => exec('insertUnorderedList') },
    { icon: ListOrdered, label: 'Danh sách số', run: () => exec('insertOrderedList') },
    { icon: Quote, label: 'Trích dẫn', run: () => exec('formatBlock', '<blockquote>') },
    {
      icon: Link2,
      label: 'Chèn liên kết',
      run: () => {
        const url = window.prompt('Nhập liên kết (https://...)');
        if (url && /^(https?:\/\/|mailto:|tel:|\/)/.test(url)) exec('createLink', url);
      },
    },
    {
      icon: ImagePlus,
      label: 'Chèn ảnh',
      run: () => {
        saveSelection();
        setPicker(true);
      },
    },
    { icon: RemoveFormatting, label: 'Xoá định dạng', run: () => exec('removeFormat') },
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-line bg-surface/70 px-1.5 py-1" role="toolbar" aria-label="Định dạng văn bản">
        {tools.map((t) => (
          <button
            key={t.label}
            type="button"
            title={t.label}
            aria-label={t.label}
            disabled={source}
            onMouseDown={(e) => e.preventDefault()}
            onClick={t.run}
            className="rounded-md p-1.5 text-ink/70 hover:bg-brand-50 hover:text-brand-700 disabled:opacity-30"
          >
            <t.icon className="h-4 w-4" />
          </button>
        ))}
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => setSource((s) => !s)}
          aria-pressed={source}
          className={cn('inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs', source ? 'bg-brand-600 text-white' : 'text-muted hover:bg-brand-50')}
        >
          <Code2 className="h-3.5 w-3.5" /> HTML
        </button>
      </div>
      {source ? (
        <textarea
          value={value}
          onChange={(e) => {
            last.current = '\u0000'; // force re-sync when returning to WYSIWYG
            onChange(e.target.value);
          }}
          className="block w-full resize-y px-3 py-2 font-mono text-xs leading-relaxed outline-none"
          style={{ minHeight }}
          aria-label="Mã HTML"
        />
      ) : (
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder ?? 'Nhập nội dung...'}
          onInput={emit}
          onBlur={() => {
            saveSelection();
            emit();
          }}
          className="prose-admin px-4 py-3 text-sm outline-none empty:before:text-muted/60 empty:before:content-[attr(data-placeholder)]"
          style={{ minHeight }}
        />
      )}
      <MediaPicker
        open={picker}
        onClose={() => setPicker(false)}
        onSelect={(urls) => {
          ref.current?.focus();
          restoreSelection();
          for (const u of urls) runEditingCommand('insertHTML', `<img src="${u.replaceAll('"', '&quot;')}" alt="" />`);
          emit();
        }}
        multiple
      />
    </div>
  );
}
