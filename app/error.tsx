"use client";
export default function ErrorPage({reset}:{reset:()=>void}){
  return <main id="main" className="wrap page"><h1>暫時無法載入</h1><button className="button" onClick={reset}>重試</button></main>;
}
