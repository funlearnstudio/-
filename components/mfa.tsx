"use client";
import {useState} from "react";
import {Button} from "./ui";
import {enroll,verifyMfa} from "@/lib/actions";
export function Mfa({factor}:{factor?:string}){
  const [entry,setEntry]=useState<{id?:string;secret?:string;error?:string}>({});
  const id=entry.id??factor;
  return <>
    {!id&&<Button onClick={async()=>setEntry(await enroll())}>設定驗證器</Button>}
    {entry.error&&<p role="alert">{entry.error}</p>}
    {entry.secret&&<p>在驗證器新增帳號，選擇時間型金鑰，輸入 <code>{entry.secret}</code>。</p>}
    {id&&<form action={verifyMfa} className="inline"><input type="hidden" name="factor" value={id}/><label>驗證器六位數代碼<input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}"/></label><Button>驗證</Button></form>}
  </>;
}
