import {checked,staff} from "@/lib/db";
import {linkResearch} from "@/lib/actions";
import {Button} from "./ui";
import type {RecordRow} from "@/lib/public";

export async function ResearchLinks({mode,row}:{mode:"research_projects"|"claims";row:RecordRow}){
  const {db}=await staff();
  const claim=mode==="claims";
  const config=claim?{table:"claim_evidence",parent:"claim_id",child:"evidence_id",resource:"evidence",title:"關聯證據"}:
    {table:"research_sources",parent:"project_id",child:"source_id",resource:"sources",title:"關聯原始資料"};
  const [relations,choices]=await Promise.all([
    db.from(config.table).select("*").eq(config.parent,row.id).then(checked),
    db.from(config.resource).select("id,title").order("title").limit(500).then(checked),
  ]);
  const attached=new Set(relations?.map(item=>item[config.child]));
  function fields(){
    return <><input type="hidden" name="parent" value={row.id}/><input type="hidden" name="slug" value={row.slug}/></>;
  }
  const available=choices?.filter(choice=>!attached.has(choice.id))??[];
  return <section><h2>{config.title}</h2>
    {choices?.filter(choice=>attached.has(choice.id)).map(choice=><form key={choice.id} action={linkResearch.bind(null,mode)} className="inline">
      {fields()}<input type="hidden" name="child" value={choice.id}/><span>{choice.title}</span><Button name="remove" value="yes" variant="outline">解除關聯</Button>
    </form>)}
    {available.length>0&&<form action={linkResearch.bind(null,mode)} className="inline">{fields()}<label>選擇資料<select name="child">{available.map(choice=><option key={choice.id} value={choice.id}>{choice.title}</option>)}</select></label><Button>建立關聯</Button></form>}
    {!(choices?.length)&&<p className="muted">先在對應模組建立可關聯的資料。</p>}
  </section>;
}
