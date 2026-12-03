import Link from "next/link";
import {staff,checked} from "@/lib/db";
import {states} from "@/lib/catalog";
import {val,type Params,dateText} from "@/components/listing";
export default async function Page({searchParams}:{searchParams:Promise<Params>}){
  const query=await searchParams;const filter=val(query,"state");
  const {db}=await staff();
  let request=db.from("articles").select("id,slug,draft,status,updated_at").order("updated_at",{ascending:false}).limit(100);
  if(Object.hasOwn(states,filter))request=request.eq("status",filter);
  const items=checked(await request);
  const {data:canWrite}=await db.rpc("allows",{capability:"articles"});
  return <><h1>文章與審核</h1>{canWrite&&<p><Link className="button" href="/admin/articles/new">建立文章</Link></p>}
    <nav className="inline" aria-label="篩選狀態"><Link href="/admin/articles">全部</Link>{Object.entries(states).map(([value,label])=><Link key={value} href={"?state="+value}>{label}</Link>)}</nav>
    {items?.length?<div className="table-wrap"><table><thead><tr><th>文章</th><th>狀態</th><th>更新時間</th></tr></thead><tbody>{items.map(row=><tr key={row.id}>
      <td><Link className="text-link" href={"/admin/articles/"+row.id}>{String(row.draft.title||row.slug)}</Link></td><td>{states[row.status as keyof typeof states]}</td><td>{dateText(row.updated_at)}</td>
    </tr>)}</tbody></table></div>:<p className="muted">目前沒有符合條件的文章。</p>}</>;
}
