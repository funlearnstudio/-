import {notFound} from "next/navigation";
import {ArticleEditor} from "@/components/editor";
import {staff} from "@/lib/db";
import {records} from "@/lib/public";
export default async function Page(){
  const {db}=await staff();
  if(!(await db.rpc("allows",{capability:"articles"})).data)notFound();
  return <><h1>建立文章</h1><ArticleEditor extraCategories={await records("categories",true)}/></>;
}
