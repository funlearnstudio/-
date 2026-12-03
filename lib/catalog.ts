export const categories = {
  international: "國際", economy: "經濟", technology: "科技", science: "科學",
  society: "社會", "media-watch": "媒體觀察", "fact-check": "事實查核", explainers: "解釋性報導",
};
export const policies = {
  about: "關於我們", mission: "媒體成立理念", ethics: "編輯倫理章程", independence: "編輯獨立原則",
  methods: "新聞研究方法", verification: "事實查核方法", ai: "AI 使用政策", conflicts: "利益衝突揭露",
  finance: "財務透明度", funding: "捐款及資金來源政策", annual: "年度營運報告",
  copyright: "著作權及引用政策", privacy: "隱私政策", terms: "使用條款", accessibility: "無障礙聲明",
  contact: "聯絡我們",
};
export const sections = [
  ["featured","編輯精選"],["international","重大國際事件"],["latest","最新報導"],["topics","深度專題"],
  ["media-watch","媒體觀察"],["fact-check","事實查核"],["explainers","解釋性報導"],
  ["science-tech","科學與科技"],["society","公共議題"],["transparency","媒體理念與透明度"],
];
export const navigation = [
  ["/","首頁"],["/latest","最新報導"],
  ...Object.entries(categories).slice(0,5).map(([key,label])=>["/category/"+key,label]),
  ["/topics","深度專題"],
  ...Object.entries(categories).slice(5).map(([key,label])=>["/category/"+key,label]),
  ["/policy/about","關於我們"],
];
export const checklist = ["主要事實","原始資料","引用語境","矛盾證據","事實與評論區分","利益衝突","授權","文字校對","編輯審核"];
export const states = {
  Draft:"草稿", Researching:"研究中", FactChecking:"查證中", InReview:"審核中",
  RevisionRequired:"退回修改", Approved:"已核准", Scheduled:"已排程", Published:"已發布", Archived:"已封存",
};
export const modules = {
  research_projects: ["研究專案","背景|研究問題|研究範圍|國家|組織|人物|研究限制"],
  research_notes: ["研究筆記","研究專案 ID|筆記|待確認事項"],
  sources: ["原始資料","原始網址|機構|作者|來源類型|發布日|查閱日|語言|引文|翻譯|附件 ID|查證狀態|備註"],
  claims: ["待查證論述","論述提出者|原始來源 ID|對應文章段落"],
  evidence: ["證據","來源 ID|支持或矛盾|證據內容|限制"],
  fact_checks: ["事實查證","論述 ID|支持證據 ID|相反證據 ID|查證過程|結果|不確定性|查證人|日期"],
  media_comparisons: ["跨媒體比較","研究專案 ID|研究筆記|研究限制"],
  media_comparison_entries: ["來源比較條目","比較 ID|來源 ID|發布時間|主張|引文|背景|原始資料"],
  timeline_events: ["事件時間軸","日期|研究專案 ID|專題 ID|事件說明"],
  profiles: ["作者","作者簡介"],
  categories: ["分類","介紹|父分類代稱"],
  tags: ["標籤","介紹"],
  topics: ["深度專題","簡介|作者|主視覺網址|延伸資料|文章代稱（逐行填寫）"],
  policy_pages: ["政策頁面","內文"],
  financial_reports: ["財務與年度報告","報告類型|年度|內文"],
  navigation_items: ["導覽與頁尾","路徑|位置（header 或 footer）|順序"],
  homepage_sections: ["首頁版面","順序"],
  site_settings: ["網站外觀","英文名稱|標語|Logo 網址|Favicon 網址|品牌色|淺色背景|淺色文字|SEO 描述|分享圖片網址|標題字體|正文字體|聯絡方式|社群網址|介紹"],
} as const;
export type Module = keyof typeof modules;
