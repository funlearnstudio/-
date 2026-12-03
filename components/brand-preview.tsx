"use client";
import {useState} from "react";
import {safeUrl} from "@/lib/content";
export function BrandPreview({formId}:{formId:string}){
  const [brand,setBrand]=useState<Record<string,string>>();
  const hex=(key:string,fallback:string)=>/^#[0-9a-f]{6}$/i.test(brand?.[key]??"")?brand?.[key]:fallback;
  const logo=safeUrl(brand?.["Logo 網址"],true);
  return <div>
    <button className="button outline-button" type="button" onClick={()=>{
      const form=document.getElementById(formId);
      if(form instanceof HTMLFormElement)setBrand(Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,String(value)])));
    }}>預覽外觀</button>
    {brand&&<section aria-label="品牌外觀預覽" className="p-6 mt-2 border" style={{background:hex("淺色背景","#faf9f6"),color:hex("淺色文字","#202624"),borderTop:"4px solid "+hex("品牌色","#263c48")}}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {logo&&<img src={logo} alt="" width="42" height="42"/>}
      <h2 style={{fontFamily:brand["標題字體"]==="sans"?"var(--sans)":"var(--serif)"}}>{brand.title||"獨立新聞編輯室"}</h2>
      <p style={{fontFamily:brand["正文字體"]==="serif"?"var(--serif)":"var(--sans)"}}>{brand["標語"]}</p>
    </section>}
  </div>;
}
