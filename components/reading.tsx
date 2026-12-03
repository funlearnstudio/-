import {createElement,type ReactNode} from "react";
import Link from "next/link";
import {type Node,type Article,safeUrl,textOf,videoUrl} from "@/lib/content";
import {dateText} from "./listing";
import {ReadingTools} from "./reading-tools";

const tags:Record<string,string>={paragraph:"p",bulletList:"ul",orderedList:"ol",listItem:"li",blockquote:"blockquote",horizontalRule:"hr",hardBreak:"br",tableRow:"tr",codeBlock:"pre"};
export function Document({body}:{body:Node}){
  const heading=(node:Node)=>Math.min(6,Math.max(2,Number(node.attrs?.level)||2));
  function render(node:Node,id:string):ReactNode{
    const children=node.content?.map((child,i)=>render(child,id+"-"+(i+1)));
    if(node.type==="text")return <span key={id}>{node.marks?.reduce<ReactNode>((value,mark)=>{
      if(mark.type==="link"){
        const url=safeUrl(mark.attrs?.href,true);
        return url?<a href={url}>{value}</a>:value;
      }
      const tag:Record<string,string>={bold:"strong",italic:"em",strike:"s",underline:"u",code:"code"};
      return tag[mark.type]?createElement(tag[mark.type],null,value):value;
    },node.text)??node.text}</span>;
    if(node.type==="heading"||node.type==="paragraph"){
      const tag=node.type==="heading"?"h"+heading(node):"p";
      return createElement(tag,{id,key:id},children,node.type==="heading"||textOf(node).trim()?<a className="anchor" href={"#"+id} aria-label="段落連結">#</a>:null);
    }
    if(node.type==="image"){
      const src=safeUrl(node.attrs?.src,true);
      if(!src)return null;
      // eslint-disable-next-line @next/next/no-img-element
      return <figure key={id}><img src={src} alt={String(node.attrs?.alt??"")} loading="lazy"/>{node.attrs?.title? <figcaption>{String(node.attrs.title)}</figcaption>:null}</figure>;
    }
    if(node.type==="table")return <div key={id} className="table-wrap"><table><tbody>{children}</tbody></table></div>;
    if(node.type==="tableCell"||node.type==="tableHeader")return createElement(node.type==="tableCell"?"td":"th",{key:id,colSpan:Number(node.attrs?.colspan??1),rowSpan:Number(node.attrs?.rowspan??1)},children);
    return tags[node.type]?createElement(tags[node.type],{key:id},children):children;
  }
  const headings=body.content?.flatMap((node,i)=>node.type==="heading"?[{id:"p-"+(i+1),label:textOf(node),level:heading(node)}]:[])??[];
  return <>
    {headings.length>0&&<nav className="toc" aria-label="文章目錄"><strong>文章目錄</strong><ol>{headings.map(h=><li key={h.id} style={{marginInlineStart:(h.level-2)*12}}><a href={"#"+h.id}>{h.label}</a></li>)}</ol></nav>}
    <div className="reading-body" id="reading-body">{body.content?.map((node,i)=>render(node,"p-"+(i+1)))}</div>
  </>;
}
export function Reading({data,slug,published,updated,preview=false,authorHref,authorBio,categoryName}:{data:Article;slug:string;published?:string;updated?:string;preview?:boolean;authorHref?:string;authorBio?:string;categoryName?:string}){
  const cover=safeUrl(data.cover,true);
  const video=videoUrl(data.video);
  const minutes=Math.max(1,Math.ceil(textOf(data.body).replace(/\s/g,"").length/450));
  return <div className="reading">
    {data.category&&<Link className="text-link" href={"/category/"+encodeURIComponent(data.category)}>{categoryName??data.category}</Link>}
    <h1>{data.title}</h1>{data.subtitle&&<p className="text-xl">{data.subtitle}</p>}
    <div className="meta inline">{data.author&&<span>作者 {authorHref?<Link className="text-link" href={authorHref}>{data.author}</Link>:data.author}</span>}
    {data.editor&&<span>編輯 {data.editor}</span>}
    {published&&<time dateTime={published}>發布於 {dateText(published)}</time>}
    {updated&&updated!==published&&<time dateTime={updated}>更新於 {dateText(updated)}</time>}<span>約 {minutes} 分鐘</span></div>
    {!preview&&<ReadingTools/>}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {cover&&<figure><img src={cover} alt={data.coverAlt} fetchPriority="high"/></figure>}
    {data.summary&&<p className="text-lg">{data.summary}</p>}
    <Document body={data.body}/>
    {data.timeline&&<section><h2>事件時間軸</h2><ol>{data.timeline.split("\n").filter(Boolean).map((line,index)=><li key={index}>{line}</li>)}</ol></section>}
    {video&&<iframe className="aspect-video w-full" src={video} title="報導補充影片" loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation" allowFullScreen/>}
    {!!data.references.length&&<section><h2>來源與參考資料</h2><ol className="list-decimal pl-6">{data.references.map((source,index)=><li key={index} id={"source-"+(index+1)}><a className="text-link" href={safeUrl(source.url)}>{source.title}</a> {source.date} {source.document}</li>)}</ol></section>}
    {data.conflicts&&<section><h2>利益衝突揭露</h2><p>{data.conflicts}</p></section>}
    {authorBio&&<section><h2>作者介紹</h2><p>{authorBio}</p></section>}
    {!!data.tags.length&&<div className="inline">{data.tags.map((tag,index)=><Link key={index} href={"/latest?tag="+encodeURIComponent(tag)} className="text-link">{tag}</Link>)}</div>}
    {!!data.topics.length&&<div className="inline"><Link className="text-link" href="/topics">瀏覽專題</Link></div>}
    {!preview&&<p><Link className="text-link" href={"/feedback?article="+slug}>回報文章錯誤</Link></p>}
  </div>;
}
