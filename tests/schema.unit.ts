import {readFileSync} from "node:fs";
import {afterAll,beforeAll,describe,expect,test} from "vitest";
import {PGlite} from "@electric-sql/pglite";

const db=new PGlite();
const owner="00000000-0000-4000-8000-000000000001";
const researcher="00000000-0000-4000-8000-000000000002";
const journalist="00000000-0000-4000-8000-000000000003";
const ctx=async(role:string,id="",aal="aal2")=>{
  const claims=JSON.stringify({sub:id,aal});
  await db.exec(`reset role; set request.jwt.claims='${claims}'; set role ${role};`);
};
const json=JSON.stringify({title:"隔離測試",body:{type:"doc",content:[{type:"paragraph",content:[{type:"text",text:"隔離內容"}]}]},private_note:"只在私人版本"});
const all=[true,true,true,true,true,true,true,true,true];
const save=(target:string|null=null,expected:string|null=null,checks=all,slug="isolated")=>db.query<{id:string}>("select save_article($1,$2,$3,$4,$5)->>'id' id",[target,expected,slug,json,checks]);
const token=async(id:string)=>(await db.query<{edit_token:string}>("select edit_token from articles where id=$1",[id])).rows[0].edit_token;
const move=async(id:string,state:string,reason="",schedule:string|null=null,kind="update")=>db.query("select transition_article($1,$2,$3,$4,$5,$6)",[id,await token(id),state,reason,schedule,kind]);

beforeAll(async()=>{
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth; create schema storage;
    create table auth.users(id uuid primary key);
    create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(current_setting('request.jwt.claims',true),'{}')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
    grant usage on schema auth,storage to anon,authenticated,service_role;
    create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(bucket_id text,name text);
    alter table storage.objects enable row level security;
    create function storage.foldername(value text) returns text[] language sql immutable as $$ select string_to_array(value,'/') $$;
    insert into auth.users values ('${owner}'),('${researcher}'),('${journalist}');
  `);
  for(const name of ["0001_newsroom","0002_storage","0003_publication_and_defaults","0004_research_relationships","0005_read_counts"]){
    await db.exec(readFileSync("supabase/migrations/"+name+".sql","utf8"));
  }
  await db.query("insert into user_roles values($1,'Owner')",[owner]);
});
afterAll(async()=>db.close());

describe("隔離資料庫與權限",()=>{
  test("管理者需要 MFA；匿名無法查閱私人資料",async()=>{
    await ctx("authenticated",owner,"aal1");
    expect((await db.query("select allows('staff') allowed")).rows).toEqual([{allowed:false}]);
    await expect(save()).rejects.toThrow();
    await ctx("anon");
    for(const table of ["articles","article_versions","reader_feedback","research_projects","sources","audit_logs","policy_versions"])await expect(db.query("select * from "+table)).rejects.toThrow();
    expect((await db.query("select * from published_articles")).rows).toEqual([]);
    expect((await db.query("select * from public_structure('categories')")).rows).toHaveLength(8);
    await expect(db.query("select * from public_structure('sources')")).rejects.toThrow();
  });

  test("單人審核、發布、草稿隔離、版本與更正",async()=>{
    await ctx("authenticated",owner);
    const {id}=(await save()).rows[0];
    const previous=await token(id);
    await save(id,previous);
    await expect(save(id,previous)).rejects.toThrow("Concurrent modification");
    await expect(move(id,"Published")).rejects.toThrow();
    await move(id,"InReview");await move(id,"Approved");await move(id,"Published");
    const first=(await db.query<{published_at:Date}>("select published_at from published_articles")).rows[0].published_at;
    const next=JSON.stringify({title:"第二版",body:{type:"doc"}});
    await db.query("select save_article($1,$2,'isolated',$3,$4)",[id,await token(id),next,all]);
    await ctx("anon");
    const published=(await db.query<{snapshot:Record<string,string>}>("select snapshot from published_articles")).rows[0].snapshot;
    expect(published.title).toBe("隔離測試");
    expect(published.private_note).toBeUndefined();
    await ctx("authenticated",owner);
    expect((await db.query("select self_review from article_reviews")).rows).toEqual([{self_review:true}]);
    await move(id,"InReview");await move(id,"Approved");
    await expect(move(id,"Published")).rejects.toThrow("Correction reason required");
    await move(id,"Published","更新公開版的測試敘述",null,"correction");
    expect((await db.query("select published_at from published_articles")).rows[0]).toEqual({published_at:first});
    expect((await db.query("select * from corrections")).rows).toHaveLength(1);
    expect((await db.query("select * from article_versions")).rows.length).toBeGreaterThan(3);
    await move(id,"Archived");
    expect((await db.query("select * from published_articles")).rows).toHaveLength(0);
  });

  test("排程防止公開提前出現，發布前檢查由資料庫強制",async()=>{
    await ctx("authenticated",owner);
    const {id}=(await save(null,null,all,"scheduled")).rows[0];
    await move(id,"InReview");await move(id,"Approved");
    await move(id,"Scheduled","",new Date(Date.now()+60000).toISOString());
    expect((await db.query("select * from published_articles")).rows).toHaveLength(0);
    await expect(db.query("select publish_due()")).rejects.toThrow();
    await db.exec("reset role; update articles set scheduled_at=now()-interval '1 minute' where slug='scheduled';");
    await ctx("service_role");
    expect((await db.query("select publish_due() count")).rows).toEqual([{count:1}]);
    await db.query("select record_article_read('scheduled')");
    await db.query("select record_article_read('unknown')");

    await ctx("authenticated",owner);
    expect((await db.query("select reads from article_read_counts")).rows).toEqual([{reads:1}]);
    const fail=(await save(null,null,all.map(()=>false),"incomplete")).rows[0].id;
    await move(fail,"InReview");await move(fail,"Approved");
    await expect(move(fail,"Published")).rejects.toThrow("Incomplete editorial review");
  });

  test("多人要求獨立審核且研究員不能發文或提高權限",async()=>{
    await ctx("authenticated",owner);
    await db.query("select assign_role($1,'Researcher',false)",[researcher]);
    await db.query("select assign_role($1,'Journalist',false)",[journalist]);
    const id=(await save(null,null,all,"multi-review")).rows[0].id;
    await move(id,"InReview");
    await expect(move(id,"Approved")).rejects.toThrow("Independent review required");
    await ctx("authenticated",researcher);
    await db.query("insert into research_projects(slug,title) values('test-private','隔離研究')");
    expect((await db.query("select * from research_projects")).rows).toHaveLength(1);
    await db.query("insert into sources(slug,title) values('source','來源')");
    await db.query("insert into research_sources select p.id,s.id from research_projects p cross join sources s");
    expect((await db.query("select * from research_sources")).rows).toHaveLength(1);
    await expect(save()).rejects.toThrow();
    await expect(db.query("select assign_role($1,'Administrator',false)",[researcher])).rejects.toThrow();
    await ctx("authenticated",journalist);
    expect((await db.query("select * from articles")).rows).toHaveLength(0);
  });

  test("政策版本及讀者意見的速率限制",async()=>{
    await ctx("authenticated",owner);
    await db.query("insert into policy_pages(slug,title) values('ethics','隔離政策')");
    await db.query("update policy_pages set status='published' where slug='ethics'");
    expect((await db.query("select * from policy_versions")).rows).toHaveLength(2);
    await ctx("service_role");
    for(let i=0;i<6;i++){
      const r=await db.query("select submit_feedback('fingerprint',null,'suggestion',null,'這是隔離測試的讀者意見內容') accepted");
      expect(r.rows).toEqual([{accepted:i<5}]);
    }
    await ctx("anon");
    await expect(db.query("select * from reader_feedback")).rejects.toThrow();
  });
});
