import {expect,test} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("首頁、行動導覽、閱讀模式及無障礙掃描",async({page},info)=>{
  await page.goto("/");
  await expect(page.getByRole("heading",{name:"獨立新聞編輯室"})).toBeVisible();
  await expect(page.getByRole("heading",{name:"編輯精選"})).toBeVisible();
  if(info.project.name==="mobile")await page.getByText("網站選單",{exact:true}).click();
  await expect(page.getByRole("navigation",{name:"主要導覽"}).getByRole("link",{name:"國際",exact:true})).toBeVisible();
  await page.getByLabel("閱讀模式").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme","dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme","dark");
  const scan=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze();
  expect(scan.violations.map(({id,nodes})=>({id,nodes:nodes.map(n=>n.target)}))).toEqual([]);
});

test("公開分類與政策入口可讀，缺少的草稿、文章與專題傳回 404",async({page,request})=>{
  for(const slug of ["international","economy","technology","science","society","media-watch","fact-check","explainers"]){
    expect((await request.get("/category/"+slug)).status()).toBe(200);
  }
  for(const path of ["/articles/never-published","/topics/missing","/category/missing","/not-a-page"]){
    expect((await request.get(path)).status()).toBe(404);
  }
  await page.goto("/transparency");
  await page.getByRole("link",{name:"財務透明度"}).click();
  await expect(page.getByText("目前尚無公開資料")).toBeVisible();
});

test("搜尋、檔案館、空 RSS、未登入後台與搜尋引擎規則",async({page,request})=>{
  await page.goto("/search");
  await page.getByLabel("關鍵字").fill("公共政策");
  await page.getByRole("button",{name:"查詢"}).click();
  await expect(page).toHaveURL(/q=/);
  await expect(page.getByText("目前尚無已發布的報導")).toBeVisible();
  await page.goto("/archive");
  await expect(page.getByLabel("檔案月份")).toBeVisible();
  const rss=await request.get("/rss.xml");
  expect(rss.headers()["content-type"]).toContain("application/rss+xml");
  expect(await rss.text()).not.toContain("<item>");
  const sitemap=await request.get("/sitemap.xml");
  expect(await sitemap.text()).not.toContain("/articles/");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading",{name:"編輯室登入"})).toBeVisible();
  const robots=await request.get("/robots.txt");
  expect(await robots.text()).toContain("Disallow: /admin");
});
