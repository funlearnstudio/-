import Link from "next/link";
import {policies} from "@/lib/catalog";
export const metadata={title:"透明度中心",alternates:{canonical:"/transparency"}};
export default function Page(){
  return <main id="main" className="wrap page"><h1>透明度中心</h1><ul className="article-list">
  {Object.entries(policies).map(([slug,title])=><li key={slug}><Link href={"/policy/"+slug}>{title}</Link></li>)}
  <li><Link href="/corrections">新聞更正紀錄</Link></li><li><Link href="/feedback">讀者申訴與更正申請</Link></li></ul></main>;
}
