import Link from "next/link";
import {Search} from "lucide-react";
import {Theme} from "@/components/theme";
import {navigation} from "@/lib/catalog";
import {records,settings,ordered} from "@/lib/public";
import {safeUrl} from "@/lib/content";

export const dynamic="force-dynamic";

export default async function PublicLayout({children}:{children:React.ReactNode}){
  const [brand,nav,categories]=await Promise.all([settings(),records("navigation_items",false),records("categories",false)]);
  const footer=[["/policy/ethics","編輯原則"],["/transparency","透明度中心"],["/policy/contact","聯絡方式"],["/policy/copyright","著作權政策"],["/policy/privacy","隱私政策"],["/corrections","更正紀錄"],["/feedback","讀者意見"]];
  function links(position:string,fallback:string[][]) {
    const custom=nav.filter(item=>item.fields["位置（header 或 footer）"]===position);
    return custom.length?ordered(custom,"順序").filter(item=>item.status==="published").flatMap(item=>{
      const path=safeUrl(item.fields["路徑"],true);
      return path?[[path,item.title]]:[];
    }):fallback;
  }
  const hidden=new Set(categories.filter(row=>row.status==="archived").map(row=>"/category/"+row.slug));
  const main=links("header",navigation).filter(([href])=>!hidden.has(href)).map(([href,label])=><Link href={href} key={href+label}>{label}</Link>);
  const logo=safeUrl(brand?.fields["Logo 網址"],true);
  const social=safeUrl(brand?.fields["社群網址"]);
  const name=brand?.title??"獨立新聞編輯室";
  return <>
    <header className="mast"><div className="wrap mast-head">
      <Link href="/" className="wordmark">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo&&<img src={logo} alt="" width="42" height="42"/>}{name}
      </Link>
      <div className="tools"><Link href="/search"><Search size={17} aria-hidden/>搜尋</Link><Theme/></div>
    </div><nav className="nav" aria-label="主要導覽"><div className="wrap">{main}</div>
    <details className="mobile-nav"><summary>網站選單</summary><div>{main}</div></details></nav></header>
    {children}
    <footer className="footer"><div className="wrap"><div><Link href="/" className="wordmark">{name}</Link>
    {brand?.fields["英文名稱"]&&<p className="meta">{brand.fields["英文名稱"]}</p>}
    {brand?.fields["聯絡方式"]&&<p className="meta">{brand.fields["聯絡方式"]}</p>}</div>
    <nav aria-label="頁尾">{links("footer",footer).map(([href,label])=><Link href={href} key={href+label}>{label}</Link>)}<Link href="/archive">新聞檔案館</Link><Link href="/rss.xml">RSS</Link>{social&&<a href={social}>社群連結</a>}</nav></div></footer>
  </>;
}
