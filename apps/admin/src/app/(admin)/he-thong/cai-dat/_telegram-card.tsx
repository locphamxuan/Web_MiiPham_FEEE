'use client';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Alert, Button, Card, CardBody, CardHeader } from '@/components/ui';
import { api } from '@/lib/api';
import { useMut } from '@/lib/hooks';

interface Chat {
  id: string;
  name: string;
  type: string;
}

const MAX_CHATS = 10;
const CHAT_TYPE: Record<string, string> = { private: 'Cá nhân', group: 'Nhóm', supergroup: 'Nhóm', channel: 'Kênh' };

/** Who receives the bot's order alerts. The bot token itself is an environment variable of the API. */
export function TelegramCard({ chatIds, canEdit }: Readonly<{ chatIds: string[]; canEdit: boolean }>) {
  const status = useQuery({ queryKey: ['telegram'], queryFn: () => api<{ configured: boolean; username: string | null }>('/admin/telegram'), enabled: canEdit, retry: false });
  const [found, setFound] = useState<Chat[] | null>(null);
  const find = useMut(() => api<Chat[]>('/admin/telegram/chats'), { onSuccess: setFound });
  const test = useMut((chatId: string) => api('/admin/telegram/test', { method: 'POST', body: { chatId } }), { success: 'Đã gửi tin thử, hãy kiểm tra Telegram' });
  const save = useMut((ids: string[]) => api('/admin/settings/telegramChatIds', { method: 'PUT', body: ids }), { success: 'Đã lưu nơi nhận thông báo Telegram', invalidate: [['settings']] });

  const nameOf = (id: string) => found?.find((c) => c.id === id)?.name;
  const available = (found ?? []).filter((c) => !chatIds.includes(c.id));
  const username = status.data?.username;

  return (
    <Card>
      <CardHeader
        title="Thông báo Telegram"
        description="Bot nhắn tin khi có đơn mới, yêu cầu mua sỉ và khách báo đã chuyển khoản"
        actions={
          status.data?.configured && (
            <Button size="sm" variant="secondary" loading={find.isPending} onClick={() => find.mutate()}>
              <RefreshCw className="h-3.5 w-3.5" /> Tìm cuộc trò chuyện
            </Button>
          )
        }
      />
      <CardBody className="space-y-4 text-sm">
        {status.data && !status.data.configured && (
          <Alert tone="warning">
            Chưa cấu hình bot. Tạo bot với @BotFather trên Telegram, đặt token vào biến môi trường <code>TELEGRAM_BOT_TOKEN</code> của API rồi khởi động lại.
          </Alert>
        )}
        {status.isError && <Alert tone="error">Không kết nối được bot. Kiểm tra lại token rồi tải lại trang.</Alert>}
        {username && (
          <p className="text-muted">
            Bot:{' '}
            <a href={`https://t.me/${username}`} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 hover:underline">
              @{username}
            </a>
            . Nhắn cho bot một tin (hoặc thêm bot vào nhóm rồi gửi <code>/start@{username}</code>), sau đó bấm “Tìm cuộc trò chuyện”.
          </p>
        )}

        <div>
          <p className="mb-2 font-medium">Nơi nhận thông báo</p>
          {chatIds.length === 0 && <p className="text-muted">Chưa chọn nơi nhận nào.</p>}
          <ul className="space-y-2">
            {chatIds.map((id) => (
              <li key={id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2">
                <span className="min-w-0 flex-1 truncate">
                  {nameOf(id) && <span className="font-medium">{nameOf(id)} </span>}
                  <span className="text-xs tabular-nums text-muted">ID {id}</span>
                </span>
                {canEdit && (
                  <>
                    <Button size="sm" variant="ghost" loading={test.isPending && test.variables === id} disabled={!status.data?.configured} onClick={() => test.mutate(id)}>
                      <Send className="h-3.5 w-3.5" /> Gửi thử
                    </Button>
                    <Button size="icon" variant="ghost" aria-label={`Bỏ nơi nhận ${nameOf(id) ?? id}`} disabled={save.isPending} onClick={() => save.mutate(chatIds.filter((x) => x !== id))}>
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>

        {found && (
          <div>
            <p className="mb-2 font-medium">Cuộc trò chuyện tìm thấy</p>
            {available.length === 0 && <p className="text-muted">Không có cuộc trò chuyện mới. Nhắn cho bot một tin rồi tìm lại.</p>}
            <ul className="space-y-2">
              {available.map((c) => (
                <li key={c.id} className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2">
                  <span className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{c.name}</span> <span className="text-xs text-muted">{CHAT_TYPE[c.type] ?? c.type}</span>
                  </span>
                  <Button size="sm" variant="secondary" disabled={save.isPending || chatIds.length >= MAX_CHATS} onClick={() => save.mutate([...chatIds, c.id])}>
                    Chọn
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
