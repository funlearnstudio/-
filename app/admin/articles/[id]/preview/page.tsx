import Link from "next/link";
import {notFound} from "next/navigation";
import {z} from "zod";
import {staff,checked} from "@/lib/db";
import {articleSchema} from "@/lib/content";
import {Reading} from "@/components/reading";
import {val,type Params} from "@/components/listing";
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Params>}){
  const {id}=await params;if(!z.uuid().safeParse(id).success)notFound();
  const query=await searchParams;const version=val(query,"version");
  const {db}=await staff();
  const row=checked(await db.from("articles").select("slug,draft").eq("id",id).maybeSingle())??notFound();
  const old=/^\d+$/.test(version)?checked(await db.from("article_versions").select("snapshot").eq("article_id",id).eq("id",version).maybeSingle())??notFound():null;
  const parsed=articleSchema.safeParse(old?.snapshot??row.draft);
  return <><Link className="text-link" href={"/admin/articles/"+id}>返回編輯</Link><p className="meta">私人預覽{old?" · 版本 "+version:""}</p>
    {parsed.success?<div style={{maxWidth:val(query,"view")==="mobile"?390:undefined,marginInline:"auto"}}><Reading preview data={parsed.data} slug={row.slug}/></div>:<p>這篇文章目前無法預覽。</p>}</>;
}
