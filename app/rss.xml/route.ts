import {articles,settings} from "@/lib/public";
function xml(text:string){return text.replace(/[<>&"']/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&apos;"}[c]!));}
export async function GET(){
  const base=process.env.SITE_URL??"http://localhost:3000";
  const [{rows},brand]=await Promise.all([articles({size:30}),settings()]);
  const meta=xml(brand?.title??"獨立新聞編輯室");
  const feed=rows.map(row=>{
    const url=xml(new URL("/articles/"+row.slug,base).href);
    return `<item><title>${xml(row.snapshot.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(row.published_at).toUTCString()}</pubDate><description>${xml(row.snapshot.summary)}</description></item>`;
  }).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${meta}</title><description>${meta}</description><link>${xml(base)}</link>${feed}</channel></rss>`,{headers:{"content-type":"application/rss+xml; charset=utf-8","cache-control":"no-store"}});
}
