import Link from "next/link";
import {login} from "@/lib/actions";
import {config} from "@/lib/db";
import {Button} from "@/components/ui";
import type {Params} from "@/components/listing";
export const metadata={title:"編輯室登入",robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<Params>}){
  const query=await searchParams;
  return <main id="main" className="wrap page"><div className="reading"><Link className="text-link" href="/">返回公開網站</Link><h1>編輯室登入</h1>
    {query.error&&<p role="alert">登入失敗，請確認帳號與密碼。</p>}
    {config()?<form className="stack" action={login}>
      <label>電子郵件<input type="email" name="email" autoComplete="username" required/></label>
      <label>密碼<input type="password" name="password" autoComplete="current-password" required/></label><div><Button>登入</Button></div>
    </form>:<p>尚未連接 Supabase。啟用編輯室的設定步驟收錄於 README。</p>}
  </div></main>;
}
