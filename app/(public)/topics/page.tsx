import Link from "next/link";
import {Empty} from "@/components/ui";
import {records} from "@/lib/public";
export const metadata={title:"深度專題",alternates:{canonical:"/topics"}};
export default async function Page(){
  const rows=await records("topics",true);
  return <main id="main" className="wrap page"><h1>深度專題</h1>{rows.length? <ul className="article-list">{rows.map(row=><li key={row.id}><Link href={"/topics/"+row.slug}>{row.title}</Link><p>{row.fields["簡介"]}</p></li>)}</ul>:<Empty>目前尚無已發布的專題</Empty>}</main>;
}
