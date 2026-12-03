import {createClient} from "@supabase/supabase-js";
import {config} from "@/lib/db";
import {slug} from "@/lib/content";
export async function POST(request:Request){
  const db=config(), key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!db||!key||process.env.ENABLE_READ_COUNTS!=="true")return new Response(null,{status:404});
  const origin=new URL(process.env.SITE_URL??request.url).origin;
  if(request.headers.get("origin")!==origin||request.headers.get("sec-fetch-site")!=="same-origin")return new Response(null,{status:403});
  const article=slug.safeParse(new URL(request.url).searchParams.get("article"));
  if(!article.success)return new Response(null,{status:400});
  const client=createClient(db.url,key,{auth:{autoRefreshToken:false,persistSession:false}});
  const {error}=await client.rpc("record_article_read",{target_slug:article.data});
  return new Response(null,{status:error?503:204,headers:{"Cache-Control":"no-store"}});
}
