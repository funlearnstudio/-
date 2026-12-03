import Link from "next/link";
import {staff} from "@/lib/db";
import {logout} from "@/lib/actions";
import {modules} from "@/lib/catalog";
import {Button} from "@/components/ui";
export const dynamic="force-dynamic";
export const metadata={title:"編輯室",robots:{index:false,follow:false}};
export default async function Layout({children}:{children:React.ReactNode}){
  await staff();
  return <div className="admin"><aside className="rail"><details open><summary>編輯室選單</summary>
    <nav aria-label="編輯室導覽"><Link href="/admin">編輯室總覽</Link><Link href="/admin/articles">文章與審核</Link><Link href="/admin/compare">並列比較</Link>
      {Object.entries(modules).map(([key,[title]])=><Link key={key} href={"/admin/manage/"+key}>{title}</Link>)}
      <Link href="/admin/media">媒體檔案庫</Link><Link href="/admin/feedback">讀者意見</Link><Link href="/admin/accounts">使用者與權限</Link><Link href="/admin/audit">操作紀錄</Link><Link href="/admin/export">資料匯出</Link>
    </nav></details></aside><div><header><Link href="/">公開網站</Link><form action={logout}><Button variant="outline">登出</Button></form></header><main id="main">{children}</main></div></div>;
}
