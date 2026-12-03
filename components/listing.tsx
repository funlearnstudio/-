import Link from "next/link";
import {Empty,Button} from "./ui";
import {articles,type Published} from "@/lib/public";
export const dateText=(date:string)=>new Intl.DateTimeFormat("zh-TW",{dateStyle:"medium",timeZone:"Asia/Taipei"}).format(new Date(date));
export function ArticleList({rows}:{rows:Published[]}){
  if(!rows.length) return <Empty/>;
  return <ul className="article-list">{rows.map(({slug,snapshot,published_at})=><li key={slug}>
    <time className="meta" dateTime={published_at}>{dateText(published_at)}</time><br/>
    <Link href={"/articles/"+slug}>{snapshot.title}</Link>{snapshot.summary&&<p>{snapshot.summary}</p>}
  </li>)}</ul>;
}
export type Params=Record<string,string|string[]|undefined>;
export const val=(params:Params,key:string)=>typeof params[key]==="string"?params[key]:"";
export async function Listing({title,description,category,params,path,children}:{title:string;description?:string;category?:string;params:Params;path:string;children?:React.ReactNode}){
  const archive=path==="/archive";
  const month=val(params,"month");
  const [year,monthNumber]=month.split("-").map(Number);
  const validMonth=/^\d{4}-(0[1-9]|1[0-2])$/.test(month)&&year>=1900;
  const from=archive&&validMonth?month+"-01":val(params,"from");
  const to=archive&&validMonth?month+"-"+new Date(Date.UTC(year,monthNumber,0)).getUTCDate():val(params,"to");
  const page=Math.min(1000,Math.max(1,Math.trunc(Number(val(params,"page")))||1));
  const {rows,total}=await articles({category:category||val(params,"category"),query:val(params,"q"),sort:val(params,"sort"),author:val(params,"author"),tag:val(params,"tag"),topic:val(params,"topic"),from,to,page});
  const pages=Math.ceil(total/12);
  function link(target:number){
    const query=new URLSearchParams();
    for(const [key,value] of Object.entries(params))if(typeof value==="string")query.set(key,value);
    query.set("page",String(target));
    return path+"?"+query.toString();
  }
  return <main id="main" className="wrap page"><h1>{title}</h1>{description&&<p>{description}</p>}
    <form className="inline filter" action={path}>
      <label>關鍵字<input name="q" defaultValue={val(params,"q")} maxLength={100}/></label>
      <label>排序<select name="sort" defaultValue={val(params,"sort")}><option value="newest">最新發布</option><option value="oldest">最早發布</option></select></label>
      {archive?<label>檔案月份<input type="month" name="month" defaultValue={month}/></label>:<>
        <label>起始日期<input type="date" name="from" defaultValue={val(params,"from")}/></label>
        <label>結束日期<input type="date" name="to" defaultValue={val(params,"to")}/></label></>}
      <details><summary>更多篩選</summary><div className="inline">
        {Object.entries({author:"作者",tag:"標籤",topic:"專題代稱",...(!category?{category:"分類代稱"}:{})}).map(([key,label])=>
          <label key={key}>{label}<input name={key} defaultValue={val(params,key)}/></label>)}
      </div></details><Button>查詢</Button>
    </form>
    {children}<ArticleList rows={rows}/>
    {pages>1&&<nav className="inline" aria-label="頁次">{page>1&&<Link href={link(page-1)}>上一頁</Link>}<span>第 {page}／{pages} 頁</span>{page<pages&&<Link href={link(page+1)}>下一頁</Link>}</nav>}
  </main>;
}
