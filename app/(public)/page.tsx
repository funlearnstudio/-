import Link from "next/link";
import {ArrowUpRight} from "lucide-react";
import {ArticleList} from "@/components/listing";
import {Empty} from "@/components/ui";
import {sections,categories} from "@/lib/catalog";
import {records,settings,ordered,articles} from "@/lib/public";
export const metadata={alternates:{canonical:"/"}};

export default async function Home(){
  const [brand,custom,topics]=await Promise.all([settings(),records("homepage_sections",false),records("topics",true)]);
  const active=custom.length?ordered(custom,"順序").filter(row=>row.status==="published").map(row=>[row.slug,row.title]):sections;
  const feed=await Promise.all(active.map(async ([key,label])=>{
    const data=key==="science-tech"?(await Promise.all(["science","technology"].map(category=>articles({category,size:3})))).flatMap(r=>r.rows).sort((a,b)=>b.published_at.localeCompare(a.published_at)).slice(0,3):
      key==="topics"||key==="transparency"?[]:(await articles({category:key in categories?key:undefined,featured:key==="featured",size:3})).rows;
    return {key,label,data};
  }));
  function body(item:typeof feed[number]){
    if(item.key==="transparency")return <p><Link className="text-link" href="/transparency">進入透明度中心 <ArrowUpRight className="inline-block" size={15}/></Link></p>;
    if(item.key==="topics")return topics.length?<ul className="article-list">{topics.slice(0,3).map(t=><li key={t.id}><Link href={"/topics/"+t.slug}>{t.title}</Link></li>)}</ul>:<Empty>目前尚無已發布的專題</Empty>;
    return <ArticleList rows={item.data}/>;
  }
  const first=feed[0];
  return <main id="main" className="wrap page front">
    <div className="hero"><div className="hero-copy"><h1>{brand?.title??"獨立新聞編輯室"}</h1>
      {brand?.fields["標語"]&&<p>{brand.fields["標語"]}</p>}{brand?.fields["介紹"]&&<p>{brand.fields["介紹"]}</p>}
      <Link className="text-link" href="/latest">瀏覽最新報導 <ArrowUpRight className="inline-block" size={15}/></Link></div>
      {first&&<section className="hero-side"><h2>{first.label}</h2>{body(first)}</section>}
    </div>
    <div className="feed">{feed.slice(1).map(item=><section className="shelf" key={item.key}><h2>{item.label}</h2>{body(item)}</section>)}</div>
  </main>;
}
