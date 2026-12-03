import Link from "next/link";
import {notFound} from "next/navigation";
import {ResearchLinks} from "@/components/research-links";
import {BrandPreview} from "@/components/brand-preview";
import {Button} from "@/components/ui";
import {val,type Params,dateText} from "@/components/listing";
import {modules,categories,sections,navigation,policies,type Module} from "@/lib/catalog";
import {staff,checked} from "@/lib/db";
import {saveRecord} from "@/lib/actions";
import type {RecordRow} from "@/lib/public";

const defaults:Partial<Record<Module,string[][]>>={
  site_settings:[["brand","獨立新聞編輯室"]],
  categories:Object.entries(categories),
  homepage_sections:sections,
  navigation_items:navigation.map(([,title],index)=>["header-"+(index+1),title]),
  policy_pages:Object.entries(policies),
};
export default async function Page({params,searchParams}:{params:Promise<{module:string}>;searchParams:Promise<Params>}){
  const {module}=await params;
  if(!Object.hasOwn(modules,module))notFound();
  const query=await searchParams;
  const table=module as Module;
  const [title,fieldNames]=modules[table];
  const privateCapability=["claims","evidence","fact_checks"].includes(table)?"verify":"research";
  const capability=["research_projects","research_notes","sources","claims","evidence","fact_checks","media_comparisons","media_comparison_entries","timeline_events"].includes(table)?privateCapability:"configure";
  const {db}=await staff();
  if(!(await db.rpc("allows",{capability})).data)return <><h1>{title}</h1><p>此角色沒有這個工作區的存取權限。</p></>;
  const rows=(checked(await db.from(table).select("*").order("updated_at",{ascending:false}).limit(150))??[]) as RecordRow[];
  const selected=val(query,"edit");
  const row=rows.find(r=>r.slug===selected);
  const suggested=defaults[table]?.find(([slug])=>slug===selected);
  const values={...row?.fields};
  if(!row&&suggested&&table==="homepage_sections")values["順序"]=String(sections.indexOf(suggested)+1);
  if(!row&&suggested&&table==="navigation_items"){
    const index=Number(suggested[0].split("-").at(-1))-1;
    values["路徑"]=navigation[index][0];values["位置（header 或 footer）"]="header";values["順序"]=String(index+1);
  }
  const history=table==="policy_pages"&&row?checked(await db.from("policy_versions").select("id,created_at,snapshot").eq("policy_id",row.id).order("id",{ascending:false}).limit(20)):[];
  return <><h1>{title}</h1>
    {query.saved&&<p role="status">已儲存。</p>}{query.error&&<p role="alert">儲存失敗，請確認權限與代稱。</p>}
    {!!rows.length&&<div className="table-wrap"><table><thead><tr><th>名稱</th><th>代稱</th><th>狀態</th><th>更新時間</th></tr></thead>
    <tbody>{rows.map(row=><tr key={row.id}><td><Link className="text-link" href={"?edit="+row.slug}>{row.title}</Link></td><td>{row.slug}</td><td>{({draft:"草稿",published:"已發布／啟用",archived:"停用"} as Record<string,string>)[row.status]}</td><td>{dateText(row.updated_at)}</td></tr>)}</tbody></table></div>}
    {defaults[table]?.some(([slug])=>!rows.some(r=>r.slug===slug))&&<details><summary>既有頁面與預設項目</summary><nav className="inline" aria-label="預設設定項目">{defaults[table]?.filter(([slug])=>!rows.some(r=>r.slug===slug)).map(([slug,label])=><Link className="text-link" key={slug} href={"?edit="+slug}>{label}</Link>)}</nav></details>}
    <div className="inline"><h2>{selected?"編輯項目":"新增項目"}</h2>{selected&&<Link className="text-link" href={"/admin/manage/"+table}>新增另一項</Link>}</div>
    <form id="record-form" key={selected} action={saveRecord.bind(null,table)} className="stack">
      <input type="hidden" name="id" value={row?.id??""}/>
      <label>代稱<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={row?.slug??suggested?.[0]??(table==="site_settings"?"brand":"")}/></label>
      <label>名稱<input name="title" required maxLength={300} defaultValue={row?.title??suggested?.[1]??""}/></label>
      {fieldNames.split("|").map(name=><label key={name}>{name}<textarea name={name} maxLength={50000} defaultValue={values[name]??""}/></label>)}
      <label>狀態<select name="status" defaultValue={row?.status??"draft"}><option value="draft">草稿</option><option value="published">發布／啟用</option><option value="archived">停用</option></select></label>
      {(table==="policy_pages"||table==="financial_reports")&&<label className="!block"><input type="checkbox" name="confirmed"/> 若選擇公開發布，確認已獲創辦人同意</label>}
      <div><Button>儲存</Button></div>
    </form>
    {row&&(table==="research_projects"||table==="claims")&&<ResearchLinks mode={table} row={row}/>}
    {table==="site_settings"&&<BrandPreview formId="record-form"/>}
    {!!history?.length&&<section><h2>政策版本紀錄</h2>{history.map(version=><details key={version.id}><summary>版本 {version.id} · {dateText(version.created_at)}</summary><pre className="whitespace-pre-wrap">{version.snapshot?.fields?.["內文"]}</pre></details>)}</section>}
  </>;
}
