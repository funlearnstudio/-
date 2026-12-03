"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {EditorContent,useEditor,type JSONContent} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {TableKit} from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import {Markdown} from "@tiptap/markdown";
import {useRouter} from "next/navigation";
import {saveArticle} from "@/lib/actions";
import {categories,checklist} from "@/lib/catalog";
import {safeUrl,type Article} from "@/lib/content";
import {Button} from "./ui";

const fields={title:"標題",subtitle:"副標題",summary:"摘要",author:"作者",editor:"編輯",cover:"封面圖片 HTTPS 網址",
  coverAlt:"封面替代文字",conflicts:"利益衝突揭露",timeline:"時間軸（每行一個事件）",video:"合法授權的影片嵌入網址"} as const;
export function ArticleEditor({id,token,initialSlug="",data,checks,extraCategories=[]}:{id?:string;token?:string;initialSlug?:string;data?:Partial<Article>;checks?:boolean[];extraCategories?:{slug:string;title:string}[]}){
  const router=useRouter();
  const form=useRef<HTMLFormElement>(null);
  const frame=useRef<HTMLDivElement>(null);
  const currentToken=useRef(token);
  const revision=useRef(0);
  const stored=useRef(0);
  const inFlight=useRef(false);
  const [message,setMessage]=useState("");
  const [busy,setBusy]=useState(false);
  const [words,setWords]=useState(0);
  const [markdown,setMarkdown]=useState("");
  const [link,setLink]=useState("");
  const [image,setImage]=useState("");
  const [alt,setAlt]=useState("");
  const [caption,setCaption]=useState("");
  const editor=useEditor({
    extensions:[StarterKit.configure({link:{openOnClick:false},heading:{levels:[2,3,4,5,6]}}),TableKit,Image,Markdown],
    content:(data?.body as JSONContent|undefined)??{type:"doc",content:[{type:"paragraph"}]},
    immediatelyRender:false,
    editorProps:{attributes:{role:"textbox","aria-multiline":"true","aria-label":"文章正文"}},
    onCreate:({editor})=>setWords(editor.getText().replace(/\s/g,"").length),
    onUpdate:({editor})=>{revision.current++;setWords(editor.getText().replace(/\s/g,"").length);},
  });
  const save=useCallback(async(auto:boolean)=>{
    if(!form.current||!editor||inFlight.current||!form.current.checkValidity())return;
    if(auto&&(!id||revision.current===stored.current))return;
    const captured=revision.current;
    const input=new FormData(form.current);
    const get=(key:string)=>String(input.get(key)??"");
    const references=get("references").split("\n").filter(line=>line.trim()).map(line=>{
      const [title="",url="",date="",document=""]=line.split("|").map(x=>x.trim());
      return {title,url,date,document};
    });
    const list=(name:string)=>get(name).split(/[,，\n]/).map(x=>x.trim()).filter(Boolean);
    const content={...Object.fromEntries(Object.keys(fields).map(key=>[key,get(key)])),category:get("category"),
      tags:list("tags"),topics:list("topics"),references,featured:input.has("featured"),body:editor.getJSON()};
    inFlight.current=true;setBusy(true);
    try {
      const result=await saveArticle({id,token:currentToken.current,slug:get("slug"),article:content,checks:checklist.map((_,i)=>input.has("c"+i))});
      if("error" in result){setMessage(result.error);return;}
      currentToken.current=result.token;
      stored.current=captured;
      setMessage(auto?"已自動保存":"已儲存");
      if(!id) router.replace("/admin/articles/"+result.id);
      else router.refresh();
    }catch {setMessage("儲存失敗，請重試。");}
    finally{inFlight.current=false;setBusy(false);}
  },[id,editor,router]);
  useEffect(()=>{
    if(!id)return;
    const timer=setInterval(()=>void save(true),12000);
    return ()=>clearInterval(timer);
  },[id,save]);
  useEffect(()=>{
    function warn(event:BeforeUnloadEvent){
      if(revision.current!==stored.current)event.preventDefault();
    }
    addEventListener("beforeunload",warn);
    return ()=>removeEventListener("beforeunload",warn);
  },[]);
  const toText=(data?.references??[]).map(r=>[r.title,r.url,r.date,r.document].join(" | ")).join("\n");
  const choices=new Map([...Object.entries(categories),...extraCategories.map(r=>[r.slug,r.title] as [string,string])]);
  return <form className="stack" ref={form} onChange={()=>revision.current++} onSubmit={e=>{e.preventDefault();void save(false);}}>
    <label>永久網址代稱<input name="slug" required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={initialSlug}/></label>
    {Object.entries(fields).filter(([key])=>key==="title"||key==="subtitle"||key==="summary").map(([name,label])=><label key={name}>{label}<input name={name} required={name==="title"} defaultValue={data?.[name as keyof typeof fields]??""}/></label>)}
    <label>分類<select name="category" defaultValue={data?.category??""}><option value="">未分類</option>{[...choices].map(([slug,title])=><option key={slug} value={slug}>{title}</option>)}</select></label>
    <div className="editor" ref={frame}>
      {editor&&<div className="editor-toolbar" role="group" aria-label="文字格式">
        {([
          ["復原",()=>editor.chain().focus().undo().run()],["重做",()=>editor.chain().focus().redo().run()],
          ["正文",()=>editor.chain().focus().setParagraph().run()],
          ...([2,3,4,5,6] as const).map(level=>["H"+level,()=>editor.chain().focus().toggleHeading({level}).run()] as const),
          ["粗體",()=>editor.chain().focus().toggleBold().run()],["斜體",()=>editor.chain().focus().toggleItalic().run()],
          ["底線",()=>editor.chain().focus().toggleUnderline().run()],["刪除線",()=>editor.chain().focus().toggleStrike().run()],
          ["圓點清單",()=>editor.chain().focus().toggleBulletList().run()],["編號清單",()=>editor.chain().focus().toggleOrderedList().run()],
          ["引文",()=>editor.chain().focus().toggleBlockquote().run()],["分隔線",()=>editor.chain().focus().setHorizontalRule().run()],
          ["程式碼",()=>editor.chain().focus().toggleCodeBlock().run()],["插入表格",()=>editor.chain().focus().insertTable({rows:3,cols:3,withHeaderRow:true}).run()],
          ["新增列",()=>editor.chain().focus().addRowAfter().run()],["新增欄",()=>editor.chain().focus().addColumnAfter().run()],
          ["刪除表格",()=>editor.chain().focus().deleteTable().run()],
        ] as const).map(([label,run])=><button key={label} type="button" onClick={()=>run()}>{label}</button>)}
        <button type="button" onClick={()=>{const request=document.fullscreenElement?document.exitFullscreen():frame.current?.requestFullscreen();void request?.catch(()=>setMessage("這個裝置無法開啟全螢幕。"));}}>專注寫作</button>
      </div>}
      <EditorContent editor={editor}/>
    </div>
    <p className="meta">{words} 字元，約 {Math.max(1,Math.ceil(words/450))} 分鐘</p>
    <details><summary>連結、圖片與 Markdown</summary>
      <div className="inline"><label>連結網址或註腳錨點（例如 #source-1）<input value={link} onChange={e=>setLink(e.target.value)}/></label>
      <Button type="button" variant="outline" onClick={()=>{const href=safeUrl(link,true);if(href&&editor){const chain=editor.chain().focus();if(editor.state.selection.empty)chain.insertContent({type:"text",text:href.startsWith("#source-")?"["+href.slice(8)+"]":href,marks:[{type:"link",attrs:{href}}]}).run();else chain.setLink({href}).run();}else setMessage("連結網址無效。");}}>插入連結</Button>
      <Button type="button" variant="outline" onClick={()=>editor?.chain().focus().unsetLink().run()}>移除連結</Button></div>
      <div className="inline"><label>圖片網址<input value={image} onChange={e=>setImage(e.target.value)}/></label>
      <label>替代文字<input value={alt} onChange={e=>setAlt(e.target.value)}/></label><label>圖說<input value={caption} onChange={e=>setCaption(e.target.value)}/></label>
      <Button type="button" variant="outline" onClick={()=>{const src=safeUrl(image,true);if(src&&alt.trim())editor?.chain().focus().setImage({src,alt,title:caption}).run();else setMessage("請輸入有效的圖片網址與替代文字。");}}>插入圖片</Button></div>
      <label>Markdown<textarea value={markdown} onChange={e=>setMarkdown(e.target.value)}/></label>
      <div className="inline"><Button type="button" variant="outline" onClick={()=>{if(editor&&markdown&&window.confirm("以 Markdown 取代目前正文？"))editor.commands.setContent(markdown,{contentType:"markdown"});}}>匯入並取代正文</Button>
      <Button type="button" variant="outline" onClick={()=>{const url=URL.createObjectURL(new Blob([editor?.getMarkdown()??""],{type:"text/markdown;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="article.md";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>下載 Markdown</Button></div>
    </details>
    <details><summary>署名、封面、來源與專題</summary><div className="stack">
      {Object.entries(fields).filter(([key])=>!["title","subtitle","summary"].includes(key)).map(([name,label])=><label key={name}>{label}<textarea name={name} defaultValue={data?.[name as keyof typeof fields]??""}/></label>)}
      <label>標籤（逗號分隔）<input name="tags" defaultValue={data?.tags?.join(",")}/></label>
      <label>專題代稱（逗號分隔）<input name="topics" defaultValue={data?.topics?.join(",")}/></label>
      <label>參考資料（每行：標題 | HTTPS 網址 | 日期 | 文件資訊）<textarea name="references" defaultValue={toText}/></label>
      <label className="!block"><input type="checkbox" name="featured" defaultChecked={data?.featured}/> 編輯精選</label>
    </div></details>
    <fieldset><legend>發布前檢查</legend><div className="inline">{checklist.map((text,i)=><label key={text} className="!block"><input type="checkbox" name={"c"+i} defaultChecked={checks?.[i]}/> {text}</label>)}</div></fieldset>
    <div className="inline"><Button disabled={busy||!editor}>儲存文章</Button><span role="status">{message}</span></div>
  </form>;
}
