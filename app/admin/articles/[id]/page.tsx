import Link from "next/link";
import {notFound} from "next/navigation";
import {z} from "zod";
import {ArticleEditor} from "@/components/editor";
import {Button} from "@/components/ui";
import {dateText,type Params} from "@/components/listing";
import {staff,checked} from "@/lib/db";
import {states} from "@/lib/catalog";
import {moveArticle} from "@/lib/actions";
import {articleSchema} from "@/lib/content";
import {records} from "@/lib/public";
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Params>}){
  const {id}=await params;if(!z.uuid().safeParse(id).success)notFound();
  const query=await searchParams;
  const {db,id:actor}=await staff();
  const row=checked(await db.from("articles").select("*").eq("id",id).maybeSingle())??notFound();
  const [review,publish,write,versions,reviews,catalog]=await Promise.all([
    db.rpc("allows",{capability:"review"}),db.rpc("allows",{capability:"publish"}),db.rpc("allows",{capability:"articles"}),
    db.from("article_versions").select("id,kind,reason,created_at").eq("article_id",id).order("id",{ascending:false}).limit(40).then(checked),
    db.from("article_reviews").select("id,decision,reason,self_review,created_at").eq("article_id",id).order("id",{ascending:false}).limit(40).then(checked),
    records("categories",true),
  ]);
  const state=row.status as keyof typeof states;
  const writer=write.data&&(row.owner_id===actor||review.data);
  const editable=writer&&!["InReview","Approved","Scheduled","Archived"].includes(state);
  const parsed=articleSchema.safeParse(row.draft);
  const transitions:(keyof typeof states)[]=[];
  if(writer&&["Draft","RevisionRequired"].includes(state))transitions.push("Researching");
  if(writer&&state==="Researching")transitions.push("FactChecking");
  if(writer&&["Draft","Researching","FactChecking","RevisionRequired"].includes(state))transitions.push("InReview");
  if(review.data&&state==="InReview")transitions.push("Approved");
  if(review.data&&["InReview","Approved","Scheduled"].includes(state))transitions.push("RevisionRequired");
  if(publish.data&&state==="Approved"){transitions.push("Published");if(!row.first_published_at)transitions.push("Scheduled");}
  if(publish.data&&["Published","Draft","RevisionRequired"].includes(state))transitions.push("Archived");
  if(publish.data&&state==="Archived")transitions.push("Draft");
  return <><h1>{parsed.data?.title??row.slug}</h1><p className="meta">狀態：{states[state]}{row.scheduled_at&&" · "+new Date(row.scheduled_at).toLocaleString("zh-TW",{timeZone:"Asia/Taipei"})}</p>
    {query.error&&<p role="alert">未能變更狀態。請檢查審核、發布前檢查、排程及更正說明。</p>}
    {query.saved&&<p role="status">已變更狀態。</p>}
    <div className="inline"><Link className="text-link" href={"/admin/articles/"+id+"/preview"}>電腦預覽</Link><Link className="text-link" href={"/admin/articles/"+id+"/preview?view=mobile"}>手機預覽</Link></div>
    {editable&&<ArticleEditor id={id} token={row.edit_token} initialSlug={row.slug} data={parsed.data} checks={row.checklist} extraCategories={catalog}/>}
    {!!transitions.length&&<section><h2>編輯與發布流程</h2><form className="stack" action={moveArticle}>
      <input type="hidden" name="id" value={id}/><input type="hidden" name="token" value={row.edit_token}/>
      <label>下一個狀態<select name="state">{transitions.map(t=><option key={t} value={t}>{states[t]}</option>)}</select></label>
      {transitions.includes("Scheduled")&&<label>排程時間（台灣時間）<input type="datetime-local" name="schedule"/></label>}
      <label>審核或更新原因<textarea name="reason"/></label>
      {row.first_published_at&&<label>公開修改類型<select name="kind"><option value="update">資訊更新</option><option value="layout">排版修正</option><option value="wording">文字修正</option><option value="correction">事實更正</option></select></label>}
      <div><Button>確認變更</Button></div></form></section>}
    <section><h2>審核紀錄</h2>{reviews?.length?<ul>{reviews.map(review=><li key={review.id}>{dateText(review.created_at)}　{states[review.decision as keyof typeof states]}　{review.self_review?"自行審核":"獨立審核"}　{review.reason}</li>)}</ul>:<p>目前沒有審核紀錄。</p>}</section>
    <section><h2>版本紀錄</h2><ul>{versions?.map(version=><li key={version.id}><Link className="text-link" href={"/admin/articles/"+id+"/preview?version="+version.id}>版本 {version.id}</Link>　{dateText(version.created_at)}　{version.reason}</li>)}</ul></section>
  </>;
}
