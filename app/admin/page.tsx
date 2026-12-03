import Link from "next/link";
import {staff,checked} from "@/lib/db";
import {dateText} from "@/components/listing";
import {states} from "@/lib/catalog";
export default async function Dashboard(){
  const {db}=await staff();
  const groups=[["已發布","published_articles","",""],["草稿","articles","status","Draft"],["研究專案","research_projects","",""],["查證項目","fact_checks","",""],["待審核","articles","status","InReview"],["已排程","articles","status","Scheduled"],["待處理意見","reader_feedback","state","pending"]];
  const counts=await Promise.all(groups.map(async ([label,table,field,value])=>{
    let query=db.from(table).select("*",{count:"exact",head:true});
    if(field)query=query.eq(field,value);
    const result=await query;return {label,count:result.error?"—":result.count??0};
  }));
  const recent=checked(await db.from("articles").select("id,status,slug,updated_at").order("updated_at",{ascending:false}).limit(8));
  const {data:analytics}=await db.rpc("allows",{capability:"export"});
  const enabled=analytics&&process.env.ENABLE_READ_COUNTS==="true";
  const totals=enabled?(checked(await db.rpc("editorial_read_totals"))??[]) as {day:string;reads:number}[]:[];
  return <><h1>編輯室總覽</h1><div className="stats">{counts.map(({label,count})=><div key={label}>{label}<strong>{count}</strong></div>)}</div>
    <h2>最近編輯工作</h2>{recent?.length?<ul>{recent.map(row=><li key={row.id}><Link className="text-link" href={"/admin/articles/"+row.id}>{row.slug}</Link>　{states[row.status as keyof typeof states]}　{dateText(row.updated_at)}</li>)}</ul>:<p className="muted">目前沒有可顯示的編輯工作。</p>}
    <p><Link className="text-link" href="/admin/audit">查看操作紀錄</Link></p>
    <h2>網站流量</h2>{enabled?<><p className="muted">最近七天的報導載入次數。重複載入可重複計數。</p>
      {totals.length?<ul>{totals.map(({day,reads:count})=><li key={day}>{day}　{count} 次</li>)}</ul>:<p>目前沒有閱讀紀錄。</p>}</>:<p className="muted">流量統計未啟用，或你的角色沒有查看權限。</p>}</>;
}
