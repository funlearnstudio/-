begin;
create function select_public_article_fields() returns trigger language plpgsql set search_path=public,pg_temp as $$
begin
 select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into new.snapshot
 from jsonb_each(new.snapshot)
 where key in ('title','subtitle','summary','author','editor','category','cover','coverAlt','tags','topics','conflicts','references','featured','timeline','video','body');
 return new;
end; $$;
create trigger public_article_fields before insert or update on published_articles
for each row execute function select_public_article_fields();
revoke execute on function select_public_article_fields() from public,anon,authenticated;

alter table policy_versions add constraint policy_version_parent foreign key(policy_id) references policy_pages(id);
create index policy_version_page on policy_versions(policy_id,id desc);
create index due_articles on articles(scheduled_at) where status='Scheduled';
create index corrections_article on corrections(article_id,created_at desc);

-- Archived structural entries serve as visibility flags. Keep their unpublished fields private.
create function public_structure(table_name text)
returns table(id uuid,slug text,title text,fields jsonb,status text,updated_at timestamptz)
language plpgsql stable security definer set search_path=public,pg_temp as $$
begin
 if table_name not in ('navigation_items','homepage_sections','categories') then raise exception 'Unknown table'; end if;
 return query execute format('select id,slug,case when status=''published'' then title else '''' end,
 case when status=''published'' then fields
 when %L=''navigation_items'' then jsonb_build_object(''位置（header 或 footer）'',fields->''位置（header 或 footer）'')
 else ''{}''::jsonb end,status,updated_at from %I where status in (''published'',''archived'') order by slug',table_name,table_name);
end; $$;
revoke execute on function public_structure(text) from public;
grant execute on function public_structure(text) to anon,authenticated;

insert into categories(slug,title,status) values
 ('international','國際','published'),('economy','經濟','published'),('technology','科技','published'),
 ('science','科學','published'),('society','社會','published'),('media-watch','媒體觀察','published'),
 ('fact-check','事實查核','published'),('explainers','解釋性報導','published');
insert into homepage_sections(slug,title,status,fields)
select slug,title,'published',jsonb_build_object('順序',position::text) from (values
 ('featured','編輯精選',1),('international','重大國際事件',2),('latest','最新報導',3),('topics','深度專題',4),
 ('media-watch','媒體觀察',5),('fact-check','事實查核',6),('explainers','解釋性報導',7),
 ('science-tech','科學與科技',8),('society','公共議題',9),('transparency','媒體理念與透明度',10)
) as sections(slug,title,position);
insert into navigation_items(slug,title,status,fields)
select placement||'-'||position,title,'published',jsonb_build_object('順序',position::text,'位置（header 或 footer）',placement,'路徑',path)
from (values
 ('header',1,'首頁','/'),('header',2,'最新報導','/latest'),('header',3,'國際','/category/international'),
 ('header',4,'經濟','/category/economy'),('header',5,'科技','/category/technology'),('header',6,'科學','/category/science'),
 ('header',7,'社會','/category/society'),('header',8,'深度專題','/topics'),('header',9,'媒體觀察','/category/media-watch'),
 ('header',10,'事實查核','/category/fact-check'),('header',11,'解釋性報導','/category/explainers'),('header',12,'關於我們','/policy/about'),
 ('footer',1,'編輯原則','/policy/ethics'),('footer',2,'透明度中心','/transparency'),('footer',3,'聯絡方式','/policy/contact'),
 ('footer',4,'著作權政策','/policy/copyright'),('footer',5,'隱私政策','/policy/privacy'),('footer',6,'更正紀錄','/corrections'),
 ('footer',7,'讀者意見','/feedback')
) as nav(placement,position,title,path);

create policy editorial_private_cleanup on storage.objects for delete to authenticated
using(bucket_id='editorial-private' and public.allows('media') and (storage.foldername(name))[1]=auth.uid()::text);
commit;
