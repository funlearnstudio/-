import {staff,checked} from "@/lib/db";
import type {RecordRow} from "@/lib/public";
import {Button} from "@/components/ui";
import {val,type Params} from "@/components/listing";
export default async function Page({searchParams}:{searchParams:Promise<Params>}){
  const query=await searchParams;
  const {db}=await staff();
  const rows=(checked(await db.from("media_comparison_entries").select("*").order("title").limit(150))??[]) as RecordRow[];
  const picked=[val(query,"left"),val(query,"right")].map(id=>rows.find(row=>row.id===id));
  return <><h1>跨媒體並列比較</h1><form className="inline">
    {["left","right"].map((key,i)=><label key={key}>{i===0?"第一個來源":"第二個來源"}<select name={key} defaultValue={val(query,key)}><option value="">選擇條目</option>{rows.map(row=><option key={row.id} value={row.id}>{row.title}</option>)}</select></label>)}<Button>比較</Button></form>
    <div className="grid gap-6 md:grid-cols-2">{picked.map((row,i)=>row&&<section key={i}><h2>{row.title}</h2><dl>{Object.entries(row.fields).map(([label,value])=><div key={label}><dt className="font-bold">{label}</dt><dd className="whitespace-pre-wrap">{value}</dd></div>)}</dl></section>)}</div></>;
}
