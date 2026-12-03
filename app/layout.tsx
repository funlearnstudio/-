import type {Metadata} from "next";
import {safeUrl} from "@/lib/content";
import {settings} from "@/lib/public";
import "@fontsource-variable/noto-sans-tc";
import "@fontsource-variable/noto-serif-tc";
import "./styles.css";

export async function generateMetadata():Promise<Metadata>{
  const brand=await settings();
  const title=brand?.title??"獨立新聞編輯室";
  const image=safeUrl(brand?.fields["分享圖片網址"],true);
  const icon=safeUrl(brand?.fields["Favicon 網址"],true);
  return {
    metadataBase:new URL(process.env.SITE_URL??"http://localhost:3000"),
    title:{default:title,template:"%s｜"+title},
    description:brand?.fields["SEO 描述"]||"獨立深度新聞媒體的公開報導與透明度入口。",
    icons:icon?[{url:icon}]:undefined,
    openGraph:{locale:"zh_TW",siteName:title,images:image?[image]:undefined},
  };
}
export default async function Layout({children}:{children:React.ReactNode}){
  const brand=await settings();
  const hex=(name:string)=>/^#[0-9a-f]{6}$/i.test(brand?.fields[name]??"")?brand?.fields[name]:undefined;
  const style={"--custom-brand":hex("品牌色"),"--custom-paper":hex("淺色背景"),"--custom-ink":hex("淺色文字"),
    "--custom-heading":brand?.fields["標題字體"]==="sans"?"var(--sans)":undefined,
    "--custom-body":brand?.fields["正文字體"]==="serif"?"var(--serif)":undefined} as React.CSSProperties;
  return <html lang="zh-Hant" suppressHydrationWarning style={style}><body><a className="skip" href="#main">跳到主要內容</a>{children}</body></html>;
}
