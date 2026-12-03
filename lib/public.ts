import { cache } from "react";
import { publicDb, checked } from "./db";
import { articleSchema, type Article } from "./content";
export type RecordRow={id:string;slug:string;title:string;fields:Record<string,string>;status:string;updated_at:string};
export type Published={article_id:string;slug:string;published_at:string;updated_at:string;snapshot:Article};
const readRecords=async(table:string,activeOnly:boolean):Promise<RecordRow[]>=>{
  const db=publicDb();
  if(!db) return [];
  const result=["navigation_items","homepage_sections","categories"].includes(table)
    ? await db.rpc("public_structure",{table_name:table})
    : await db.from(table).select("*").order("slug");
  const rows=(checked(result)??[]) as RecordRow[];
  return activeOnly ? rows.filter(row=>row.status==="published") : rows;
};
export const records=cache(readRecords);
export const settings=cache(async()=> (await records("site_settings",true)).find(r=>r.slug==="brand"));
export function ordered(rows:RecordRow[],field:string) {
  return [...rows].sort((a,b)=>(Number(a.fields[field])||0)-(Number(b.fields[field])||0));
}

type Filter={category?:string;query?:string;sort?:string;from?:string;to?:string;author?:string;tag?:string;topic?:string;featured?:boolean;page?:number;size?:number};
function sanitize(rows:unknown[]):Published[]{
  return rows.flatMap(item=>{
    const row=item as Omit<Published,"snapshot">&{snapshot:unknown};
    const checked=articleSchema.safeParse(row.snapshot);
    return checked.success?[{...row,snapshot:checked.data}]:[];
  });
}
export async function articles(filter:Filter={}) {
  const db=publicDb();
  if(!db) return {rows:[] as Published[],total:0};
  const size=filter.size??12;
  const offset=((filter.page??1)-1)*size;
  let query=db.from("published_articles").select("*",{count:"exact"});
  if(filter.category) query=query.eq("snapshot->>category",filter.category);
  if(filter.author) query=query.eq("snapshot->>author",filter.author);
  if(filter.tag) query=query.contains("snapshot",{tags:[filter.tag]});
  if(filter.topic) query=query.contains("snapshot",{topics:[filter.topic]});
  if(filter.featured) query=query.contains("snapshot",{featured:true});
  if(filter.from && /^\d{4}-\d{2}-\d{2}$/.test(filter.from)) query=query.gte("published_at",filter.from);
  if(filter.to && /^\d{4}-\d{2}-\d{2}$/.test(filter.to)) query=query.lte("published_at",filter.to+"T23:59:59.999Z");
  const word=filter.query?.replace(/[^\p{L}\p{N}\s-]/gu," ").trim().slice(0,100);
  if(word) query=query.or(`snapshot->>title.ilike.%${word}%,snapshot->>summary.ilike.%${word}%,snapshot->>body.ilike.%${word}%`);
  const result=await query.order("published_at",{ascending:filter.sort==="oldest"}).order("slug").range(offset,offset+size-1);
  return {rows:sanitize(checked(result)??[]),total:result.count??0};
}

export const article=cache(async(slug:string)=>{
  const db=publicDb();
  if(!db) return undefined;
  const row=checked(await db.from("published_articles").select("*").eq("slug",slug).maybeSingle());
  return sanitize(row?[row]:[])[0];
});
