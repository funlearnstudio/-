# 新聞編輯室

- 使用 Node.js 24 或 22.12 以上、npm 與 Next.js App Router。
- 公開讀取使用匿名 Supabase client。管理操作先驗證登入與能力，再由 RLS 或 RPC 驗證。
- 文章公開列只由 PostgreSQL 發布交易寫入。修改與排程處理需保留發布時間、版本與更正紀錄。
- 測試資料只在隔離測試資料庫建立。公開站維持零篇種子報導。
- 先跑 npm run typecheck、npm run lint、npm test、npm run e2e 與 npm run build。新增 migration 時更新隔離測試的 migration 載入。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
