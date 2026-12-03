# 獨立新聞編輯室

使用 Next.js App Router、TypeScript、React、Tailwind CSS、Supabase PostgreSQL、Auth、Storage 與 Tiptap。公開站初始只有導覽和空狀態。暫用名稱「獨立新聞編輯室」可在後台更換。

## 在 Mac 或其他電腦啟動

使用 Node.js 24 和 npm。在解壓縮後的 `newsroom` 目錄執行：

```sh
npm ci
npm run dev
```

開啟 http://localhost:3000。無環境變數時可瀏覽空版公開站。編輯室入口為 http://localhost:3000/login。

## 設定 Supabase

1. 開立獨立測試專案與正式專案。先套用 `supabase/migrations` 內的 SQL，依檔名順序執行，或用 Supabase CLI 執行 `supabase db push`。
2. 在 Auth 關閉公開註冊，開啟 TOTP 驗證。設定正確的 Site URL、允許的登入回呼網域及供邀請或復原使用的郵件服務。第一個帳號可由專案管理者建立並安全設定初始密碼。
3. 在 Auth Users 查到創辦人的使用者 UUID，確認身分後從 SQL Editor 執行：

   ```sql
   insert into public.user_roles (user_id, role)
   values ('在這裡填入使用者的 UUID', 'Owner');
   ```

4. 複製 `.env.example` 到 `.env.local`，填入專案網址、Publishable Key 與本機網址。若開放讀者意見，另外填入伺服器專用 Service Role Key 及隨機密鑰，可用 `openssl rand -hex 32` 產生。
5. 重新啟動開發伺服器。到 `/login` 登入後，按畫面指示在驗證器輸入金鑰並完成 TOTP。網站擁有者及系統管理員都需要 TOTP。
6. 若要啟用排程，開啟 Supabase Cron 的 `pg_cron`，執行 `supabase/schedule.sql`。以測試專案確認到期文章發布及撤下結果。

## GitHub 與 Vercel

將程式放入你建立的 GitHub 儲存庫，保留 `.gitignore`，讓 GitHub Actions 檢查型別、Lint、單元、資料庫、瀏覽器與正式建置。在 Vercel 匯入儲存庫並選擇 Next.js 和 Node.js 24。加入相同環境變數，正式環境的 `SITE_URL` 使用 HTTPS 正式網域，預覽環境使用隔離資料庫。完成正式資料庫 migrations 再部署。Vercel Function 的請求大小上限可能低於應用程式設定，請以實際方案驗證上傳限制。

## 專案文件

- [系統與資料庫架構](docs/ARCHITECTURE.md)
- [編輯室操作手冊](docs/EDITORIAL.md)
- [安全檢查、測試與已知限制](docs/VERIFICATION.md)

若要啟用以天和文章聚合的報導載入統計，可將 `ENABLE_READ_COUNTS` 設為 `true`，並設定服務端金鑰。需求與開發原始提示詞收錄於 [DEVELOPMENT_PROMPT.md](docs/DEVELOPMENT_PROMPT.md)。
