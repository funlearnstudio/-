import {staff,checked} from "@/lib/db";
import {modules} from "@/lib/catalog";
export async function GET(){
  const {db}=await staff();
  if(!(await db.rpc("allows",{capability:"export"})).data)return new Response("權限不足",{status:403});
  const tables=["articles","article_versions","article_reviews","article_checklists","published_articles","corrections","policy_versions","media_assets","reader_feedback","audit_logs","user_roles",...Object.keys(modules)];
  const exports=await Promise.all(tables.map(async table=>{
    const rows:unknown[]=[];
    const key=table==="published_articles"?"article_id":table==="article_checklists"?"article_id":table==="user_roles"?"user_id":"id";
    for(let start=0;;start+=500){
      let query=db.from(table).select("*").order(key);
      if(table==="user_roles")query=query.order("role");
      const page=checked(await query.range(start,start+499))??[];
      rows.push(...page);
      if(page.length<500)break;
    }
    return [table,rows];
  }));
  return Response.json({exportedAt:new Date().toISOString(),tables:Object.fromEntries(exports)},{
    headers:{"Content-Disposition":'attachment; filename="newsroom-export.json"',"Cache-Control":"private, no-store"},
  });
}
