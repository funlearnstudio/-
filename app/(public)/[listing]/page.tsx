import {notFound} from "next/navigation";
import Link from "next/link";
import {Listing,type Params,val} from "@/components/listing";
import {records} from "@/lib/public";
const titles={latest:"最新報導",search:"搜尋",archive:"新聞檔案館"};
type Props={params:Promise<{listing:string}>;searchParams:Promise<Params>};
function title(name:string){if(!Object.hasOwn(titles,name))notFound();return titles[name as keyof typeof titles];}
export async function generateMetadata({params}:Props){
  const {listing}=await params;
  return {title:title(listing),alternates:{canonical:"/"+listing},robots:listing==="search"?{index:false,follow:true}:undefined};
}
export default async function Page({params,searchParams}:Props){
  const {listing}=await params;
  const query=await searchParams;
  const heading=title(listing);
  const word=val(query,"q").trim().toLocaleLowerCase("zh-TW");
  const matches=listing==="search"&&word?(await Promise.all(["profiles","topics"].map(table=>records(table,true)))).flatMap((rows,index)=>rows.filter(row=>[row.title,row.fields["作者簡介"],row.fields["簡介"]].some(text=>text?.toLocaleLowerCase("zh-TW").includes(word))).slice(0,12).map(row=>({row,path:(index===0?"/authors/":"/topics/")+row.slug}))):[];
  return <Listing title={heading} params={query} path={"/"+listing}>{matches.length>0&&<section><h2>符合的作者與專題</h2><ul className="article-list">{matches.map(({row,path})=><li key={path}><Link href={path}>{row.title}</Link></li>)}</ul></section>}</Listing>;
}
