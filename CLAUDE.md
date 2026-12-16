# Project rules – B2B Cosmetics platform (Frontend repo)

## Git workflow (mandatory)

- **Always create a new branch from `dev` before any change** – new feature, bug fix, refactor or config. Never commit directly to `main` or `dev`; merge via pull request (`feature → dev → main`).
  - Naming: `feat/<short-name>`, `fix/<short-name>`, `chore/<short-name>`, `refactor/<short-name>`, `docs/<short-name>`.
- **Split commits by context** – one logical change per commit (e.g. shared components, one feature area, config, deploy). Never one giant commit.
- Commit messages: English, concise, Conventional Commits style (`feat(web): ...`, `fix(admin): ...`).
- **No co-author lines and no AI/tool attribution** in commit messages or PR descriptions – authorship stays with the repository owner.
- **Commit and push on your own once the work is verified** – no need to ask first. Author is the repository owner only: no `Co-Authored-By`, no AI/tool attribution.
- **Verify thoroughly before every commit**: typecheck, tests and the build of both apps must pass; remove temporary files and dead code.
- **CI must be green**: reproduce the CI job from a clean checkout (fresh `pnpm install --frozen-lockfile`, no local `.env`/`node_modules`/`.next`), e.g. in a `node:22` container, because a warm machine hides missing build-script approvals. After pushing, check the GitHub Actions run for the pushed commit and fix any failure immediately.
- **SonarQube (SonarCloud) quality gate must pass** – it is a required check (Render's `checksPass` also waits for it). No new vulnerabilities, bugs or security hotspots; keep code smells out of new code: pin GitHub Actions to a full commit SHA, run containers as a non-root user, prefer `Set#has`, optional chaining, `replaceAll`, no nested ternaries or nested template literals, no `async` without `await`, cognitive complexity ≤ 15. Never edit applied Prisma migrations to silence Sonar (they are excluded in `.sonarcloud.properties`). After pushing, read the gate via `https://sonarcloud.io/api/qualitygates/project_status?projectKey=locphamxuan_<repo>&pullRequest=<n>` and fix any failure.
- New dependencies with install scripts must be added to `allowBuilds` in `pnpm-workspace.yaml` (pnpm 12 fails the install otherwise).

## Stack & layout

- Monorepo: pnpm workspaces + Turborepo. Node ≥ 22, TypeScript 6, Next.js 16 (App Router), React 19, Tailwind CSS 4.
- `apps/web` – customer storefront (SSR/ISR for SEO, next-intl with messages in `apps/web/messages/vi.json`).
- `apps/admin` – staff admin dashboard (client-rendered, TanStack Query, react-hook-form + zod).
- `packages/shared` – zod schemas, status enums/labels, state machines, permissions, pricing helpers. **Copy of the package in the backend repo (`Web_MiiPham_BEEE`)** – keep both identical; change it in the same release on both sides.
- Backend (NestJS API) lives in the separate repo `Web_MiiPham_BEEE`.
- Both apps call the API through a same-origin rewrite `/api/v1/*` → `API_URL` (see each `next.config.ts`) so httpOnly auth cookies stay first-party. Server Components on the storefront call `API_URL` directly.
- Design tokens (brand colors, font) live in each app's `src/app/globals.css` `@theme` block – rebrand there.

## Rules to preserve

- Never compute final prices/totals on the client – always use the API (`POST /store/cart/price`, order/quote responses). Client-side `resolveUnitPrice` is preview only.
- Quantity must respect MOQ; show API validation messages (Vietnamese) to the user.
- The storefront must never display cost prices, suppliers, exact stock or internal notes (the store API does not return them – don't add workarounds).
- AI-generated marketing content is a draft until approved by someone with `marketing.approve`; the UI hides actions the current staff user lacks permission for, but the API is the authority.
