# Web_MiiPham_FEEE – Frontend XQ Beauty & Health (mỹ phẩm, thực phẩm chức năng, sâm Hàn Quốc)

- `apps/web` – Website khách hàng (storefront): danh mục, chi tiết sản phẩm, giỏ hàng, mua lẻ / mua sỉ / đặt qua Zalo, tài khoản, tra cứu đơn, tin tức.
- `apps/admin` – Admin Dashboard: tổng quan, sản phẩm, tồn kho, nhà cung cấp, đơn hàng, báo giá, khách hàng, nội dung, AI marketing, nhân viên, cài đặt.
- `packages/shared` – schema/trạng thái/phân quyền dùng chung (bản sao giống hệt trong repo BE).

Backend (API): [Web_MiiPham_BEEE](https://github.com/locphamxuan/Web_MiiPham_BEEE).

## Chạy môi trường phát triển

Cần API đang chạy ở `http://localhost:4000` (xem README repo BE).

```bash
pnpm install
pnpm --filter @b2b/shared build
pnpm dev:web      # http://localhost:3000
pnpm dev:admin    # http://localhost:3001
```

Biến môi trường (tuỳ chọn, mặc định trỏ API local): `API_URL` (địa chỉ API, dùng cho proxy `/api/v1` và Server Components), `NEXT_PUBLIC_SITE_URL` (URL storefront, dùng cho SEO/sitemap).

## Kiểm tra

```bash
pnpm typecheck
pnpm build
```

## Triển khai

Xem [docs/deployment.md](docs/deployment.md): storefront lên Vercel, admin lên Netlify (bản demo), hoặc Docker trên VPS.

## Quy trình nhánh

`main` (bản ổn định) ← `dev` (tích hợp) ← `feat/*`, `fix/*`, `chore/*`… tạo từ `dev`, merge qua Pull Request.
