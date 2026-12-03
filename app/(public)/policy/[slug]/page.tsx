import {notFound} from "next/navigation";
import {policies} from "@/lib/catalog";
import {records} from "@/lib/public";
import {Empty} from "@/components/ui";
import {dateText} from "@/components/listing";
type Props={params:Promise<{slug:string}>};
async function get(slug:string){
  const row=(await records("policy_pages",true)).find(r=>r.slug===slug);
  const title=row?.title??(Object.hasOwn(policies,slug)?policies[slug as keyof typeof policies]:notFound());
  return {title,row};
}
export async function generateMetadata({params}:Props){const {slug}=await params;return {title:(await get(slug)).title,alternates:{canonical:"/policy/"+slug}};}
export default async function Page({params}:Props){
  const {slug}=await params;const {title,row}=await get(slug);
  const reports=["finance","annual"].includes(slug)?(await records("financial_reports",true)).filter(r=>r.fields["報告類型"]===slug):[];
  return <main id="main" className="wrap page"><div className="reading"><h1>{title}</h1>
    {row?.fields["內文"]?<div className="reading-body whitespace-pre-wrap">{row.fields["內文"]}</div>:!reports.length&&<Empty>目前尚無公開資料</Empty>}
    {row&&<p className="meta">更新於 {dateText(row.updated_at)}</p>}
    {reports.map(r=><section key={r.id}><h2>{r.title}</h2><p>{r.fields["年度"]}</p><div className="whitespace-pre-wrap">{r.fields["內文"]}</div></section>)}</div></main>;
}
