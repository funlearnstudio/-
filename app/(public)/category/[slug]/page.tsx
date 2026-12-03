import Link from "next/link";
import {notFound} from "next/navigation";
import {categories} from "@/lib/catalog";
import {Listing,type Params} from "@/components/listing";
import {records} from "@/lib/public";
type Props={params:Promise<{slug:string}>;searchParams:Promise<Params>};
async function lookup(slug:string){
  const rows=await records("categories",false);
  const row=rows.find(x=>x.slug===slug);
  const title=row?.title??(Object.hasOwn(categories,slug)?categories[slug as keyof typeof categories]:undefined);
  if(!title || (row&&row.status!=="published"))notFound();
  return {title,row,children:rows.filter(x=>x.status==="published"&&x.fields["父分類代稱"]===slug)};
}
export async function generateMetadata({params}:Props){const {slug}=await params;return {title:(await lookup(slug)).title,alternates:{canonical:"/category/"+slug}};}
export default async function Page({params,searchParams}:Props){
  const {slug}=await params;
  const {title,row,children}=await lookup(slug);
  return <Listing title={title} description={row?.fields["介紹"]} category={slug} params={await searchParams} path={"/category/"+slug}>
    {children.length>0&&<nav aria-label="子分類" className="inline">{children.map(child=><Link key={child.id} href={"/category/"+child.slug}>{child.title}</Link>)}</nav>}
  </Listing>;
}
