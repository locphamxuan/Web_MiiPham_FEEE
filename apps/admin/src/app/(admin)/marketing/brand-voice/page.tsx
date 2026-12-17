'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { Permission } from '@b2b/shared';
import { RequirePerm } from '@/components/forbidden';
import { Alert, Button, Card, CardBody, CardHeader, Field, Input, LoadingBlock, PageHeader, TagInput, Textarea } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { nullify } from '@/lib/catalog';
import { formatDate } from '@/lib/format';
import { useMut } from '@/lib/hooks';
import type { BrandVoice } from '@/lib/types';

const schema = z.object({
  name: z.string().trim().min(1, 'Nhập tên').max(80),
  tone: z.string().trim().min(3, 'Mô tả giọng văn (tối thiểu 3 ký tự)').max(300),
  audience: z.string().trim().min(3, 'Mô tả khách hàng mục tiêu').max(300),
  rules: z.string().trim().max(3000),
  bannedPhrases: z.array(z.string().trim().min(1).max(80)).max(100),
});
type FormValues = z.infer<typeof schema>;

function VoiceForm({ voice }: Readonly<{ voice: BrandVoice | null }>) {
  const { can } = useAuth();
  const canEdit = can(Permission.MarketingApprove);
  const { register, handleSubmit, control, formState, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: voice?.name ?? 'Giọng thương hiệu',
      tone: voice?.tone ?? '',
      audience: voice?.audience ?? '',
      rules: voice?.rules ?? '',
      bannedPhrases: voice?.bannedPhrases ?? [],
    },
  });
  const save = useMut((v: FormValues) => api<BrandVoice>('/admin/marketing/brand-voice', { method: 'PUT', body: { ...v, rules: nullify(v.rules) } }), {
    success: 'Đã lưu brand voice',
    invalidate: [['brand-voice']],
    onSuccess: (v) => reset({ name: v.name, tone: v.tone, audience: v.audience, rules: v.rules ?? '', bannedPhrases: v.bannedPhrases }),
  });
  const e = formState.errors;
  return (
    <form onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
      <PageHeader
        title="Brand voice"
        description={voice ? `Cập nhật ${formatDate(voice.updatedAt, true)}` : 'Chưa thiết lập – AI sẽ dùng giọng văn mặc định'}
        actions={
          canEdit && (
            <Button type="submit" loading={save.isPending} disabled={!formState.isDirty}>
              Lưu
            </Button>
          )
        }
      />
      {!canEdit && (
        <Alert tone="info" className="mb-4">
          Chỉ người có quyền duyệt nội dung marketing mới được chỉnh sửa brand voice.
        </Alert>
      )}
      <fieldset disabled={!canEdit} className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Định hướng nội dung" description="AI dùng các thông tin này khi viết mô tả sản phẩm và bài đăng mạng xã hội" />
          <CardBody className="grid gap-4">
            <Field label="Tên" required error={e.name?.message}>
              <Input {...register('name')} />
            </Field>
            <Field label="Giọng văn" required error={e.tone?.message} hint="VD: thân thiện, chuyên nghiệp, đáng tin cậy; xưng 'chúng tôi', gọi khách là 'anh/chị'">
              <Textarea rows={2} {...register('tone')} />
            </Field>
            <Field label="Khách hàng mục tiêu" required error={e.audience?.message} hint="VD: chủ shop mỹ phẩm, spa, salon tóc tại tỉnh lẻ">
              <Textarea rows={2} {...register('audience')} />
            </Field>
            <Field label="Quy tắc bổ sung" error={e.rules?.message} hint="Mỗi quy tắc một dòng">
              <Textarea rows={6} {...register('rules')} placeholder={'Không cam kết hiệu quả điều trị\nLuôn nhắc chính sách giá sỉ theo số lượng'} />
            </Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Cụm từ cấm" description="Nội dung AI chứa các cụm này sẽ bị đánh dấu cần kiểm tra và không tự động đăng" />
          <CardBody>
            <Controller control={control} name="bannedPhrases" render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="VD: trị dứt điểm" />} />
            <p className="mt-3 text-xs text-muted">Hệ thống luôn tự kiểm tra thêm các từ ngữ y tế nhạy cảm (điều trị, chữa khỏi...) theo quy định quảng cáo mỹ phẩm.</p>
          </CardBody>
        </Card>
      </fieldset>
    </form>
  );
}

export default function BrandVoicePage() {
  const { data, isLoading } = useQuery({ queryKey: ['brand-voice'], queryFn: async () => (await api<BrandVoice | null>('/admin/marketing/brand-voice')) ?? null });
  return <RequirePerm perm={Permission.MarketingRead}>{isLoading ? <LoadingBlock /> : <VoiceForm key={data?.id ?? 'new'} voice={data ?? null} />}</RequirePerm>;
}
