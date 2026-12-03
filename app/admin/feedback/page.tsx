import {staff,checked} from "@/lib/db";
import {reply} from "@/lib/actions";
import {Button} from "@/components/ui";
import {dateText,type Params} from "@/components/listing";
export default async function Page({searchParams}:{searchParams:Promise<Params>}){
  const query=await searchParams;
  const {db}=await staff();
  const rows=checked(await db.from("reader_feedback").select("*").order("created_at",{ascending:false}).limit(100));
  return <><h1>讀者意見</h1>{query.saved&&<p role="status">已儲存處理紀錄。</p>}{query.error&&<p role="alert">未能儲存。</p>}
    {rows?.length?rows.map(row=><section key={row.id} className="filter"><h2>{row.kind}</h2><p className="meta">{dateText(row.created_at)}　{row.article_slug}</p>
      <p className="whitespace-pre-wrap">{row.message}</p>{row.email&&<p>聯絡信箱：{row.email}</p>}
      <form action={reply} className="stack"><input type="hidden" name="id" value={row.id}/>
      <label>處理紀錄或回覆草稿<textarea name="response" defaultValue={row.response}/></label>
      <div className="inline"><label>狀態<select name="status" defaultValue={row.state}><option value="pending">待處理</option><option value="answered">已回覆</option><option value="closed">結案</option></select></label><Button>儲存處理紀錄</Button></div></form></section>):<p>目前沒有可顯示的意見。</p>}
  </>;
}
