import {notFound} from "next/navigation";
import {article,articles,records} from "@/lib/public";
import {checked,publicDb} from "@/lib/db";
import {ReadCount} from "@/components/read-count";
import {Reading} from "@/components/reading";
import {ArticleList,dateText} from "@/components/listing";
import {categories} from "@/lib/catalog";
import {safeUrl} from "@/lib/content";
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props){
  const {slug}=await params;
  const row=await article(slug);
  if(!row)notFound();
  const image=safeUrl(row.snapshot.cover,true);
  return {title:row.snapshot.title,description:row.snapshot.summary,alternates:{canonical:"/articles/"+slug},openGraph:{type:"article" as const,title:row.snapshot.title,description:row.snapshot.summary,publishedTime:row.published_at,modifiedTime:row.updated_at,images:image?[image]:undefined}};
}
export default async function Page({params}:Props){
  const {slug}=await params;
  const row=await article(slug);
  if(!row)notFound();
  const data=row.snapshot;
  const db=publicDb()!;
  const [related,changes,profiles,catalog]=await Promise.all([
    articles({category:data.category,size:5}),
    db.from("corrections").select("id,kind,description,created_at").eq("article_id",row.article_id).order("created_at",{ascending:false}).then(checked),
    records("profiles",true),records("categories",true),
  ]);
  const publicAuthor=profiles.find(p=>p.title===data.author);
  const category=catalog.find(c=>c.slug===data.category)?.title??categories[data.category as keyof typeof categories];
  const base=process.env.SITE_URL??"http://localhost:3000";
  const url=new URL("/articles/"+slug,base).href;
  const structured=[
    {"@context":"https://schema.org","@type":"NewsArticle",headline:data.title,description:data.summary,datePublished:row.published_at,dateModified:row.updated_at,mainEntityOfPage:url,author:data.author?{"@type":"Person",name:data.author}:undefined,image:safeUrl(data.cover,true)},
    {"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"首頁",item:base},{"@type":"ListItem",position:2,name:data.title,item:url}]},
  ];
  return <main id="main" className="wrap page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structured).replace(/</g,"\\u003c")}}/>
    {process.env.ENABLE_READ_COUNTS==="true"&&<ReadCount slug={slug}/>}
    <Reading data={data} slug={slug} published={row.published_at} updated={row.updated_at} categoryName={category} authorHref={publicAuthor?"/authors/"+publicAuthor.slug:undefined} authorBio={publicAuthor?.fields["作者簡介"]}/>
    <div className="reading">
    {!!changes?.length&&<section><h2>更正與更新紀錄</h2><ul className="article-list">{changes.map(change=><li key={change.id}><time>{dateText(change.created_at)}</time><p>{change.description}</p></li>)}</ul></section>}
    {related.rows.some(r=>r.slug!==slug)&&<section><h2>相關報導</h2><ArticleList rows={related.rows.filter(r=>r.slug!==slug).slice(0,4)}/></section>}
    </div></main>;
}
