import {staff,checked} from "@/lib/db";
import {upload} from "@/lib/actions";
import {Button} from "@/components/ui";
import {type Params,dateText} from "@/components/listing";
export default async function Page({searchParams}:{searchParams:Promise<Params>}){
  const query=await searchParams;
  const {db}=await staff();
  if(!(await db.rpc("allows",{capability:"media"})).data)return <><h1>媒體檔案庫</h1><p>此角色沒有檔案庫存取權限。</p></>;
  const files=checked(await db.from("media_assets").select("*").order("created_at",{ascending:false}).limit(100))??[];
  const signed=files.length?checked(await db.storage.from("editorial-private").createSignedUrls(files.map(f=>f.path),120)):[];
  const urls=new Map(signed?.map(f=>[f.path,f.signedUrl]));
  return <><h1>媒體檔案庫</h1>{query.saved&&<p role="status">已上傳。</p>}{query.error&&<p role="alert">上傳失敗，請檢查檔案格式及大小。</p>}
    <form className="stack" action={upload}><label>檔案（JPEG、PNG、WebP、AVIF 或 PDF，最多 10 MB）<input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,application/pdf" required/></label>
      <label>檔案名稱<input name="title" required/></label><label>替代文字或文件說明<input name="alt" required/></label>
      <label>授權與來源<input name="credit" required/></label><div><Button>上傳私人檔案</Button></div></form>
    <h2>檔案</h2>{files.length?<ul>{files.map(file=><li key={file.id}><strong>{file.title}</strong>　{dateText(file.created_at)}　{file.credit}　{urls.get(file.path)&&<a className="text-link" href={urls.get(file.path)??undefined} rel="noreferrer">開啟私人檔案</a>}</li>)}</ul>:<p>目前沒有私人檔案。</p>}</>;
}
