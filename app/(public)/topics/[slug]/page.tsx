import {notFound} from "next/navigation";
import {articles,records} from "@/lib/public";
import {dateText,ArticleList} from "@/components/listing";
import {safeUrl} from "@/lib/content";
type Props={params:Promise<{slug:string}>};
async function get(slug:string){return (await records("topics",true)).find(r=>r.slug===slug)??notFound();}
export async function generateMetadata({params}:Props){const {slug}=await params;const row=await get(slug);return {title:row.title,description:row.fields["簡介"],alternates:{canonical:"/topics/"+slug}};}
export default async function Page({params}:Props){
  const {slug}=await params;const row=await get(slug);
  const {rows}=await articles({topic:slug,size:100});
  const order=(row.fields["文章代稱（逐行填寫）"]??"").split(/\s+/);
  const index=(slug:string)=>order.includes(slug)?order.indexOf(slug):999;
  rows.sort((a,b)=>index(a.slug)-index(b.slug));
  const cover=safeUrl(row.fields["主視覺網址"],true);
  return <main id="main" className="wrap page"><h1>{row.title}</h1><p>{row.fields["簡介"]}</p>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {cover&&<img src={cover} alt={row.title} loading="lazy"/>}
    <p className="meta">{row.fields["作者"]}　更新於 {dateText(row.updated_at)}</p><ArticleList rows={rows}/>
    {row.fields["延伸資料"]&&<section><h2>延伸資料</h2><p className="whitespace-pre-wrap">{row.fields["延伸資料"]}</p></section>}</main>;
}
