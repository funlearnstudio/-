import {staff,checked} from "@/lib/db";
import {role} from "@/lib/actions";
import {Button} from "@/components/ui";
import type {Params} from "@/components/listing";
export default async function Page({searchParams}:{searchParams:Promise<Params>}){
  const query=await searchParams;
  const {db}=await staff();
  if(!(await db.rpc("allows",{capability:"accounts"})).data)return <><h1>使用者與權限</h1><p>此角色沒有權限管理能力。</p></>;
  const [users,roles]=await Promise.all([db.from("user_roles").select("*").order("role").then(checked),db.from("roles").select("name").neq("name","Owner").order("name").then(checked)]);
  return <><h1>使用者與權限</h1><p>邀請在 Supabase Auth 完成。網站擁有者可用獲邀者的使用者 UUID 指派角色。</p>
    {query.saved&&<p role="status">已更新角色。</p>}{query.error&&<p role="alert">角色更新失敗。</p>}
    <form className="inline" action={role}><label>使用者 UUID<input name="user" required/></label><label>角色<select name="role">{roles?.map(row=><option key={row.name}>{row.name}</option>)}</select></label>
      <label>操作<select name="mode"><option value="add">指派</option><option value="remove">移除</option></select></label><Button>更新角色</Button></form>
    <ul>{users?.map(row=><li key={row.user_id+row.role}>{row.user_id}　{row.role}</li>)}</ul></>;
}
