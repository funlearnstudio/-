import {staff,checked} from "@/lib/db";
import {dateText} from "@/components/listing";
export default async function Page(){
  const {db}=await staff();
  const rows=checked(await db.from("audit_logs").select("*").order("id",{ascending:false}).limit(100));
  return <><h1>操作紀錄</h1>{rows?.length?<div className="table-wrap"><table><thead><tr><th>日期</th><th>事件</th><th>資料</th><th>操作者</th></tr></thead>
    <tbody>{rows.map(row=><tr key={row.id}><td>{dateText(row.created_at)}</td><td>{row.action}</td><td>{row.entity} {row.entity_id}</td><td>{row.actor??"系統"}</td></tr>)}</tbody></table></div>:<p>目前沒有可顯示的操作紀錄。</p>}</>;
}
