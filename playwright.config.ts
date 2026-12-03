import {defineConfig} from "@playwright/test";
export default defineConfig({
  testDir:"tests",testMatch:"**/*.e2e.ts",workers:2,
  use:{baseURL:"http://127.0.0.1:3410",launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}},
  projects:[{name:"desktop",use:{viewport:{width:1440,height:900}}},{name:"tablet",use:{viewport:{width:768,height:1024}}},{name:"mobile",use:{viewport:{width:390,height:844}}}],
  webServer:{command:"npm run dev -- --hostname 127.0.0.1 --port 3410",url:"http://127.0.0.1:3410",reuseExistingServer:false,timeout:120000,
    env:{NEXT_PUBLIC_SUPABASE_URL:"",NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"",SITE_URL:"http://127.0.0.1:3410"}},
});
