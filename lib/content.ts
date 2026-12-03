import {z} from "zod";
export const slug = z.string().min(1).max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
export const label = z.string().trim().min(1).max(300);
export const plain = z.string().trim().max(5000);
export function safeUrl(value:unknown, local=false) {
  if(typeof value!=="string" || /[\\\s]/.test(value)) return undefined;
  if(local && /^#(?:source-|p-)[0-9-]+$/.test(value)) return value;
  if(local && value.startsWith("/") && !value.startsWith("//")) return value;
  try { const url=new URL(value); return url.protocol==="https:" && !url.username && !url.password ? url.href : undefined; } catch { return undefined; }
}
export type Node = {type:string;text?:string;attrs?:Record<string,unknown>;marks?:{type:string;attrs?:Record<string,unknown>}[];content?:Node[]};
const types = new Set(["doc","paragraph","heading","text","hardBreak","bulletList","orderedList","listItem","blockquote","horizontalRule","codeBlock","table","tableRow","tableCell","tableHeader","image"]);
const marks = new Set(["bold","italic","strike","underline","code","link"]);
const rawNode=z.object({type:z.string(),text:z.string().max(250000).optional(),attrs:z.record(z.string(),z.unknown()).optional(),marks:z.array(z.object({type:z.string(),attrs:z.record(z.string(),z.unknown()).optional()})).max(12).optional(),content:z.array(z.unknown()).optional()});
export function cleanDocument(input:unknown):Node {
  let count=0;
  function clean(value:unknown,depth:number):Node {
    if(depth>32 || ++count>12000) throw new Error("文件結構超出限制");
    const item=rawNode.parse(value);
    if(!types.has(item.type)) throw new Error("不支援此文件節點");
    const result:Node={type:item.type};
    if(item.type==="text") {
      result.text=item.text??"";
      result.marks=item.marks?.filter(mark=>marks.has(mark.type)).flatMap(mark=>{
        if(mark.type!=="link") return [{type:mark.type}];
        const href=safeUrl(mark.attrs?.href,true);
        return href?[{type:"link",attrs:{href}}]:[];
      });
    }
    if(item.type==="heading") result.attrs={level:Math.min(6,Math.max(2,Math.trunc(Number(item.attrs?.level)||2)))};
    if(item.type==="image") {
      const src=safeUrl(item.attrs?.src,true);
      if(!src) throw new Error("圖片網址需使用 HTTPS");
      const alt=label.parse(item.attrs?.alt);
      result.attrs={src,alt,title:typeof item.attrs?.title==="string"?item.attrs.title.slice(0,300):""};
    }
    if(["tableCell","tableHeader"].includes(item.type)) {
      result.attrs={colspan:Math.min(12,Math.max(1,Math.trunc(Number(item.attrs?.colspan)||1))),rowspan:Math.min(12,Math.max(1,Math.trunc(Number(item.attrs?.rowspan)||1)))};
    }
    if(item.content?.length) result.content=item.content.map(child=>clean(child,depth+1));
    return result;
  }
  const doc=clean(input,0);
  if(doc.type!=="doc") throw new Error("文件無效");
  return doc;
}
const source=z.object({title:label,url:z.string().refine(v=>!!safeUrl(v)),date:z.string().max(30),document:z.string().max(500)});
export const articleSchema=z.object({
  title:label,subtitle:plain,summary:plain,author:plain,editor:plain,
  category:z.string().max(120),cover:z.string().refine(v=>!v||!!safeUrl(v,true)),coverAlt:plain,
  tags:z.array(label).max(30),topics:z.array(slug).max(30),conflicts:plain,
  references:z.array(source).max(100),featured:z.boolean(), timeline:plain,video:z.string().refine(v=>!v||!!videoUrl(v)),
  body:z.unknown().transform((value,ctx)=>{try{return cleanDocument(value);}catch{ctx.addIssue({code:"custom",message:"文章文件無效"});return z.NEVER;}}),
});
export type Article = z.output<typeof articleSchema>;
export function videoUrl(input:unknown) {
  const src=safeUrl(input);
  if(!src) return undefined;
  const url=new URL(src);
  if(url.hostname==="www.youtube-nocookie.com" && /^\/embed\/[\w-]{11}$/.test(url.pathname)) return url.origin+url.pathname;
  if(url.hostname==="player.vimeo.com" && /^\/video\/\d+$/.test(url.pathname)) return url.origin+url.pathname;
}
export function textOf(node:Node):string {
  return node.text??node.content?.map(textOf).join(node.type==="doc"?"\n":"")??"";
}
