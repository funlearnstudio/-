import type {MetadataRoute} from "next";
import {articles,records} from "@/lib/public";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
  const base=process.env.SITE_URL??"http://localhost:3000";
  const listing:MetadataRoute.Sitemap=[{url:new URL("/",base).href}];
  for(let page=1;;page++){
    const {rows,total}=await articles({page,size:100});
    listing.push(...rows.map(row=>({url:new URL("/articles/"+row.slug,base).href,lastModified:row.updated_at})));
    if(page*100>=total)break;
  }
  const groups=[["topics","topics"],["policy_pages","policy"],["profiles","authors"],["categories","category"]];
  const items=await Promise.all(groups.map(([table])=>records(table,true)));
  items.forEach((rows,index)=>listing.push(...rows.map(row=>({url:new URL("/"+groups[index][1]+"/"+row.slug,base).href,lastModified:row.updated_at}))));
  return listing;
}
