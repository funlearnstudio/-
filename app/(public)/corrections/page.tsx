import Link from "next/link";
import {checked,publicDb} from "@/lib/db";
import {Empty} from "@/components/ui";
import {dateText} from "@/components/listing";
export const metadata={title:"新聞更正紀錄",alternates:{canonical:"/corrections"}};
export default async function Page(){
  const db=publicDb();
  const rows=db?checked(await db.from("corrections").select("id,description,created_at").order("created_at",{ascending:false}).limit(100)):null;
  return <main id="main" className="wrap page"><h1>新聞更正紀錄</h1>{rows?.length?<ul className="article-list">{rows.map(row=><li key={row.id}><time>{dateText(row.created_at)}</time><p>{row.description}</p></li>)}</ul>:<Empty>目前尚無公開更正紀錄</Empty>}<Link href="/feedback" className="text-link">提出更正申請</Link></main>;
}
