"use client";
import {useEffect,useRef} from "react";
export function ReadCount({slug}:{slug:string}){
  const sent=useRef("");
  useEffect(()=>{
    if(sent.current===slug||navigator.doNotTrack==="1")return;
    sent.current=slug;
    void fetch("/api/reads?article="+encodeURIComponent(slug),{method:"POST",keepalive:true,credentials:"omit"}).catch(()=>{});
  },[slug]);
  return null;
}
