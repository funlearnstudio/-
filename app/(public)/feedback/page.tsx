import {Button} from "@/components/ui";
import {submitFeedback} from "@/lib/actions";
import {config} from "@/lib/db";
import {val,type Params} from "@/components/listing";
export const metadata={title:"讀者意見",robots:{index:false,follow:true}};
export default async function Page({searchParams}:{searchParams:Promise<Params>}){
  const params=await searchParams;
  const enabled=!!(config()&&process.env.SUPABASE_SERVICE_ROLE_KEY&&process.env.FEEDBACK_SECRET);
  return <main id="main" className="wrap page"><div className="reading"><h1>讀者意見</h1>
    {val(params,"sent")&&<p role="status">已收到你的意見。</p>}
    {val(params,"error")&&<p role="alert">未能送出。請確認內容，或稍後再試。</p>}
    {enabled?<form action={submitFeedback} className="stack">
      <input type="hidden" name="article" value={val(params,"article")}/>
      <label>意見類型<select name="kind"><option>建議</option><option>補充資料</option><option>回報錯誤</option><option>更正申請</option><option>聯絡編輯室</option></select></label>
      <label>電子郵件（選填）<input type="email" name="email" maxLength={254}/></label>
      <label>內容<textarea name="message" required minLength={10} maxLength={5000}/></label>
      <div hidden><label>網站<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
      <div><Button>送出意見</Button></div>
    </form>:<p className="muted">讀者意見表單尚未開放。</p>}
  </div></main>;
}
