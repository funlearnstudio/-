import {notFound} from "next/navigation";
import {records,articles} from "@/lib/public";
import {ArticleList} from "@/components/listing";
export default async function Page({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const row=(await records("profiles",true)).find(r=>r.slug===slug)??notFound();
  const {rows}=await articles({author:row.title});
  return <main id="main" className="wrap page"><h1>{row.title}</h1><p>{row.fields["作者簡介"]}</p><ArticleList rows={rows}/></main>;
}
