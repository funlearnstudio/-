"use client";
import {useEffect,useState} from "react";
import {Button} from "./ui";
export function ReadingTools(){
  const [progress,setProgress]=useState(0);
  const [font,setFont]=useState(18);
  const [message,setMessage]=useState("");
  useEffect(()=>{
    function update(){
      const body=document.getElementById("reading-body");
      if(body){const box=body.getBoundingClientRect();setProgress(Math.min(100,Math.max(0,Math.round((innerHeight-box.top)/Math.max(1,box.height)*100))));}
    }
    addEventListener("scroll",update,{passive:true});addEventListener("resize",update);update();
    return ()=>{removeEventListener("scroll",update);removeEventListener("resize",update);};
  },[]);
  useEffect(()=>{
    const body=document.getElementById("reading-body");
    if(body)body.style.fontSize=(font/16)+"rem";
  },[font]);
  return <div className="reading-controls">
    <progress value={progress} max={100} aria-label="閱讀進度"/>
    <Button variant="outline" onClick={()=>setFont(v=>Math.max(16,v-2))}>縮小文字</Button>
    <Button variant="outline" onClick={()=>setFont(v=>Math.min(30,v+2))}>放大文字</Button>
    <Button variant="outline" onClick={()=>window.print()}>列印</Button>
    <Button variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(location.href);setMessage("已複製連結");}catch{setMessage("無法自動複製，請複製網址列的連結");}}}>分享連結</Button>
    <span role="status">{message}</span>
  </div>;
}
