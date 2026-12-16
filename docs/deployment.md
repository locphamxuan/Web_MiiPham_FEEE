# Triển khai Frontend

Cả 2 app gọi API qua đường dẫn cùng domain `/api/v1/*`, được Next.js rewrite tới `API_URL`. Nhờ vậy cookie đăng nhập là cookie first-party, không bị trình duyệt chặn. **`API_URL` được chốt lúc build** – đổi API thì phải deploy lại.

Trước tiên deploy API theo `docs/deployment.md` của repo BE (khuyến nghị Render + Supabase) và có URL dạng `https://<api>.onrender.com`.

## Storefront (`apps/web`) → Vercel

1. `vercel login`, sau đó ở thư mục gốc repo chạy `cd apps/web && vercel link` để tạo project mới (ví dụ `b2b-web`). Hoặc import repo trên vercel.com và đặt **Root Directory = `apps/web`**.
2. Biến môi trường (Production + Preview):

| Biến | Giá trị |
|---|---|
| `API_URL` | `https://<api>.onrender.com` |
| `NEXT_PUBLIC_SITE_URL` | `https://<web>.vercel.app` (hoặc tên miền riêng) |
| `ENABLE_EXPERIMENTAL_COREPACK` | `1` |

3. `vercel --prod`. Lệnh cài đặt/build đã khai báo sẵn trong [apps/web/vercel.json](../apps/web/vercel.json).

## Admin (`apps/admin`) → Vercel

Giống storefront: import cùng repo thành project thứ hai (ví dụ `b2b-admin`) với **Root Directory = `apps/admin`** (cấu hình trong [apps/admin/vercel.json](../apps/admin/vercel.json)). Biến môi trường: `API_URL = https://<api>.onrender.com`, `NEXT_PUBLIC_WEB_URL = https://<web>.vercel.app` (tạo link báo giá gửi khách), `ENABLE_EXPERIMENTAL_COREPACK = 1`.

### Admin → Netlify (cách khác)

1. `netlify login` → `netlify init` (hoặc "Add new site → Import from Git" trên app.netlify.com).
2. **Base directory = `apps/admin`**. Lệnh build và thư mục publish đọc từ [apps/admin/netlify.toml](../apps/admin/netlify.toml). Plugin Next.js của Netlify được áp dụng tự động.
3. Biến môi trường: `API_URL = https://<api>.vercel.app`, `NEXT_PUBLIC_WEB_URL = https://<web>.vercel.app` (dùng để tạo link báo giá gửi khách), `COREPACK_ENABLE_DOWNLOAD_PROMPT = 0`.
4. Deploy: `netlify deploy --build --prod`.

> Hai app chạy được trên cả 2 nền tảng: mỗi app đều có `vercel.json` và `netlify.toml`.

## Sau khi có URL frontend

Quay lại service API trên Render (tab **Environment**), đặt `CORS_ORIGINS=https://<web>.vercel.app,https://<admin>.vercel.app`, cùng với `WEB_URL` và `ADMIN_URL` (Render tự deploy lại khi lưu). API từ chối request ghi dữ liệu (POST/PATCH…) đến từ origin không nằm trong danh sách này.

## CI/CD

- **CI** – [.github/workflows/ci.yml](../.github/workflows/ci.yml): typecheck, test và build cả `web` lẫn `admin` ở mọi lần push lên bất kỳ nhánh nào (check gắn với commit nên pull request cũng thấy).
- **CD** – Vercel tự deploy: push vào nhánh production (mặc định `main`) → bản Production; mỗi pull request → một bản Preview có link riêng.
- Nên bật branch protection cho `dev`/`main`, bắt buộc check `Typecheck, tests, build (web + admin)` trước khi merge.

## VPS (Docker)

Mỗi app có `Dockerfile` (Next.js standalone, build context = gốc repo). Thường không chạy riêng lẻ mà dùng `infra/docker-compose.prod.yml` của repo BE: compose đó build `web`/`admin` từ thư mục repo FE (`FRONTEND_DIR`) với `API_URL=http://api:4000`.
