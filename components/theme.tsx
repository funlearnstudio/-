"use client";
import {useEffect,useRef} from "react";
import {SunMoon} from "lucide-react";
export function Theme(){
  const control=useRef<HTMLSelectElement>(null);
  useEffect(()=>{
    const saved=localStorage.getItem("news-theme");
    const theme=saved==="dark"||saved==="light"?saved:"system";
    document.documentElement.dataset.theme=theme;
    if(control.current)control.current.value=theme;
  },[]);
  return <label className="theme"><SunMoon size={17} aria-hidden/><span className="sr-only">閱讀模式</span>
    <select ref={control} defaultValue="system" onChange={e=>{
      const theme=e.currentTarget.value;
      document.documentElement.dataset.theme=theme;
      localStorage.setItem("news-theme",theme);
    }}>
      <option value="system">跟隨系統</option><option value="light">淺色</option><option value="dark">深色</option>
    </select></label>;
}
