"use server";
import {createHmac} from "node:crypto";
import {createClient} from "@supabase/supabase-js";
import {revalidatePath} from "next/cache";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {z} from "zod";
import {config,sessionDb,staff} from "./db";
import {articleSchema,label,plain,safeUrl,slug} from "./content";
import {modules,states,type Module} from "./catalog";

const uuid=z.uuid();
const field=(form:FormData,key:string)=>String(form.get(key)??"");
function refresh(){revalidatePath("/","layout");}
export async function login(form:FormData){
  const db=await sessionDb();
  if(!db)redirect("/login?error=config");
  const parsed=z.object({email:z.email(),password:z.string().min(1).max(200)}).safeParse({email:field(form,"email"),password:field(form,"password")});
  if(!parsed.success)redirect("/login?error=credentials");
  const {error}=await db.auth.signInWithPassword(parsed.data);
  if(error)redirect("/login?error=credentials");
  redirect("/admin");
}
export async function logout(){
  const db=await sessionDb();
  await db?.auth.signOut();
  redirect("/login");
}
export async function enroll(){
  const db=await sessionDb();
  if(!db || !(await db.auth.getClaims()).data?.claims.sub)redirect("/login");
  const {data,error}=await db.auth.mfa.enroll({factorType:"totp",friendlyName:"編輯室"});
  if(error)return {error:"無法建立驗證器"};
  return {id:data.id,secret:data.totp.secret};
}
export async function verifyMfa(form:FormData){
  const db=await sessionDb();
  if(!db || !(await db.auth.getClaims()).data?.claims.sub)redirect("/login");
  const code=field(form,"code"), factorId=uuid.parse(field(form,"factor"));
  if(!/^\d{6}$/.test(code))redirect("/access?error=1");
  const {error}=await db.auth.mfa.challengeAndVerify({factorId,code});
  if(error)redirect("/access?error=1");
  redirect("/admin");
}

export async function saveArticle(input:{id?:string;token?:string;slug:string;article:unknown;checks:boolean[]}){
  const parsed=z.object({id:uuid.optional(),token:uuid.optional(),slug,article:articleSchema,checks:z.array(z.boolean()).length(9)}).safeParse(input);
  if(!parsed.success)return {error:"請檢查標題、網址、參考資料格式與正文。"};
  const {db}=await staff();
  const a=parsed.data;
  if(a.article.cover&&!a.article.coverAlt)return {error:"封面圖片需要替代文字。"};
  const result=await db.rpc("save_article",{target:a.id??null,expected:a.token??null,article_slug:a.slug,content:a.article,checks:a.checks});
  if(result.error)return {error:"儲存失敗。資料可能已被修改、網址重複，或目前狀態無法編輯。"};
  const saved=z.object({id:uuid,token:uuid}).parse(result.data);
  revalidatePath("/admin");
  return saved;
}
export async function moveArticle(form:FormData){
  const {db}=await staff();
  const id=uuid.parse(field(form,"id"));
  const state=field(form,"state");
  if(!Object.hasOwn(states,state))redirect("/admin/articles/"+id+"?error=1");
  const date=field(form,"schedule");
  const timestamp=date && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(date) ? new Date(date+"+08:00") : null;
  const result=await db.rpc("transition_article",{target:id,expected:uuid.parse(field(form,"token")),next_state:state,
    reason:plain.parse(field(form,"reason")),schedule_at:timestamp&&!Number.isNaN(+timestamp)?timestamp.toISOString():null,
    revision_kind:z.enum(["layout","wording","update","correction"]).parse(field(form,"kind")),
  });
  refresh();
  redirect("/admin/articles/"+id+(result.error?"?error=1":"?saved=1"));
}

export async function saveRecord(module:Module,form:FormData){
  if(!Object.hasOwn(modules,module))throw new Error("無效模組");
  const {db}=await staff();
  const [,indexes]=modules[module];
  const fields=Object.fromEntries(indexes.split("|").map(key=>[key,z.string().max(50000).parse(field(form,key))]));
  const status=z.enum(["draft","published","archived"]).parse(field(form,"status"));
  if(["policy_pages","financial_reports"].includes(module) && status==="published" && !form.has("confirmed"))redirect("/admin/manage/"+module+"?error=1");
  const id=field(form,"id");
  const record={slug:slug.parse(field(form,"slug")),title:label.parse(field(form,"title")),status,fields,updated_at:new Date().toISOString()};
  if(module==="navigation_items" && !safeUrl(fields["路徑"],true))throw new Error("導覽網址無效");
  const result=id?await db.from(module).update(record).eq("id",uuid.parse(id)).select("id").single():await db.from(module).insert(record).select("id").single();
  refresh();
  redirect("/admin/manage/"+module+(result.error?"?error=1":"?saved=1"));
}

export async function submitFeedback(form:FormData){
  const settings=config(),secret=process.env.FEEDBACK_SECRET,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!settings||!secret||!service)redirect("/feedback?error=1");
  const name=field(form,"article");
  const parsed=z.object({article:z.union([slug,z.literal("")]),kind:z.enum(["建議","補充資料","回報錯誤","更正申請","聯絡編輯室"]),message:z.string().trim().min(10).max(5000),email:z.union([z.literal(""),z.email().max(254)])}).safeParse({
    article:name,kind:field(form,"kind"),message:field(form,"message"),email:field(form,"email"),
  });
  if(!parsed.success||field(form,"website"))redirect("/feedback?error=1");
  const head=await headers();
  const forwarded=head.get("x-vercel-forwarded-for")??"";
  const ip=forwarded.split(",")[0]?.trim()||"unassigned";
  const hash=createHmac("sha256",secret).update(ip).digest("hex");
  const db=createClient(settings.url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.rpc("submit_feedback",{fingerprint:hash,slug:name||null,topic:parsed.data.kind,address:parsed.data.email||null,body:parsed.data.message});
  redirect("/feedback?"+(error||!data?"error=1":"sent=1"));
}
export async function reply(form:FormData){
  const {db}=await staff();
  const result=await db.rpc("resolve_feedback",{target:uuid.parse(field(form,"id")),next_state:z.enum(["pending","answered","closed"]).parse(field(form,"status")),reply:plain.parse(field(form,"response"))});
  redirect("/admin/feedback?"+(result.error?"error=1":"saved=1"));
}
export async function role(form:FormData){
  const {db}=await staff();
  const result=await db.rpc("assign_role",{target:uuid.parse(field(form,"user")),requested:label.parse(field(form,"role")),remove_role:field(form,"mode")==="remove"});
  redirect("/admin/accounts?"+(result.error?"error=1":"saved=1"));
}
const imageTypes=["image/jpeg","image/png","image/webp","image/avif","application/pdf"];
export async function upload(form:FormData){
  const {db,id}=await staff();
  const {data:allowed}=await db.rpc("allows",{capability:"media"});
  const file=form.get("file");
  if(!allowed||!(file instanceof File)||!imageTypes.includes(file.type)||file.size>10*1024*1024||file.size<16)redirect("/admin/media?error=1");
  const head=Buffer.from(await file.slice(0,16).arrayBuffer());
  const prefix=head.toString("hex");
  const signatures:Record<string,boolean>={"image/jpeg":prefix.startsWith("ffd8ff"),"image/png":prefix.startsWith("89504e470d0a1a0a"),
    "image/webp":head.toString("ascii",0,4)==="RIFF"&&head.toString("ascii",8,12)==="WEBP","image/avif":head.toString("ascii",4,12)==="ftypavif","application/pdf":head.toString("ascii",0,5)==="%PDF-"};
  if(!signatures[file.type])redirect("/admin/media?error=1");
  const path=id+"/"+crypto.randomUUID()+"."+file.type.split("/")[1];
  const row={path,title:label.parse(field(form,"title")),alt:label.parse(field(form,"alt")),credit:label.parse(field(form,"credit"))};
  const result=await db.storage.from("editorial-private").upload(path,file,{contentType:file.type,upsert:false});
  if(result.error)redirect("/admin/media?error=1");
  const {error}=await db.from("media_assets").insert(row);
  if(error){await db.storage.from("editorial-private").remove([path]);redirect("/admin/media?error=1");}
  redirect("/admin/media?saved=1");
}

export async function linkResearch(mode:"research_projects"|"claims",form:FormData){
  const {db}=await staff();
  const parent=uuid.parse(field(form,"parent"));
  const child=uuid.parse(field(form,"child"));
  const options=mode==="claims"?
    {table:"claim_evidence",parent:"claim_id",child:"evidence_id",module:"claims",capability:"verify"}:
    {table:"research_sources",parent:"project_id",child:"source_id",module:"research_projects",capability:"research"};
  if(!(await db.rpc("allows",{capability:options.capability})).data)redirect("/admin");
  const result=form.has("remove")
    ?await db.from(options.table).delete().eq(options.parent,parent).eq(options.child,child)
    :mode==="claims"
      ?await db.from("claim_evidence").upsert({claim_id:parent,evidence_id:child},{ignoreDuplicates:true})
      :await db.from("research_sources").upsert({project_id:parent,source_id:child},{ignoreDuplicates:true});
  redirect("/admin/manage/"+options.module+"?edit="+slug.parse(field(form,"slug"))+(result.error?"&error=1":"&saved=1"));
}
