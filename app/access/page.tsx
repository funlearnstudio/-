import {redirect} from "next/navigation";
import {Mfa} from "@/components/mfa";
import {Button} from "@/components/ui";
import {sessionDb} from "@/lib/db";
import {logout} from "@/lib/actions";
import type {Params} from "@/components/listing";
export const metadata={title:"編輯室驗證",robots:{index:false,follow:false}};
export default async function Access({searchParams}:{searchParams:Promise<Params>}){
  const db=await sessionDb();
  if(!db || !(await db.auth.getClaims()).data?.claims.sub)redirect("/login");
  const {data}=await db.auth.mfa.listFactors();
  const query=await searchParams;
  return <main id="main" className="wrap page"><div className="reading"><h1>編輯室驗證</h1><p>請完成二階段驗證。若驗證後仍無法進入，請聯絡站方確認你的編輯室角色。</p>
  {query.error&&<p role="alert">驗證失敗，請重新輸入最新代碼。</p>}
  <Mfa factor={data?.totp.find(f=>f.status==="verified")?.id}/><form className="mt-4" action={logout}><Button variant="outline">登出</Button></form></div></main>;
}
