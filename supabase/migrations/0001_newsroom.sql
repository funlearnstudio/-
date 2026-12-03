begin;
create table roles (name text primary key);
create table permissions (name text primary key);
create table role_permissions (role text references roles, permission text references permissions, primary key(role,permission));
create table user_roles (user_id uuid references auth.users on delete cascade, role text references roles, primary key(user_id,role));
insert into roles values ('Owner'),('Administrator'),('Editor-in-Chief'),('Editor'),('Journalist'),('Researcher'),('FactChecker'),('Reviewer'),('Viewer');
insert into permissions values ('staff'),('articles'),('review'),('publish'),('research'),('verify'),('configure'),('feedback'),('accounts'),('export'),('media');
insert into role_permissions select r.name,p.name from roles r cross join permissions p
where r.name in ('Owner','Administrator') or p.name='staff'
or (r.name='Editor-in-Chief' and p.name in ('articles','review','publish','research','verify','feedback','media'))
or (r.name='Editor' and p.name in ('articles','review','research','verify','feedback','media'))
or (r.name='Journalist' and p.name in ('articles','research','media'))
or (r.name='Researcher' and p.name='research')
or (r.name='FactChecker' and p.name in ('verify','research'))
or (r.name='Reviewer' and p.name='review');
create function allows(capability text) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
select exists(select 1 from user_roles u join role_permissions p using(role)
where u.user_id=auth.uid() and p.permission=capability
and (u.role not in ('Owner','Administrator') or auth.jwt()->>'aal'='aal2'));
$$;
create table audit_logs (
 id bigint generated always as identity primary key, actor uuid, action text not null,
 entity text not null, entity_id text, created_at timestamptz not null default now()
);
create function audit_write() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into audit_logs(actor,action,entity,entity_id)
 values(auth.uid(),TG_OP,TG_TABLE_NAME,coalesce(to_jsonb(new)->>'id',to_jsonb(old)->>'id',to_jsonb(new)->>'user_id',to_jsonb(old)->>'user_id'));
 return coalesce(new,old);
end; $$;
create type article_status as enum ('Draft','Researching','FactChecking','InReview','RevisionRequired','Approved','Scheduled','Published','Archived');
create table articles (
 id uuid primary key default gen_random_uuid(), slug text unique not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 owner_id uuid not null default auth.uid() references auth.users, status article_status not null default 'Draft',
 draft jsonb not null default '{}' check(jsonb_typeof(draft)='object' and octet_length(draft::text)<500000),
 checklist boolean[] not null default array_fill(false,array[9]) check(cardinality(checklist)=9),
 updated_at timestamptz not null default now(), first_published_at timestamptz, scheduled_at timestamptz,
 approved_by uuid references auth.users, edit_token uuid not null default gen_random_uuid()
);
create table article_versions (
 id bigint generated always as identity primary key, article_id uuid not null references articles,
 snapshot jsonb not null, actor uuid references auth.users, reason text not null,
 kind text not null check(kind in ('save','publish','scheduled','layout','wording','update','correction')),
 created_at timestamptz not null default now()
);
create index article_versions_article on article_versions(article_id,id desc);
create table article_reviews (
 id bigint generated always as identity primary key, article_id uuid not null references articles,
 reviewer uuid not null references auth.users, self_review boolean not null, decision article_status not null,
 reason text not null, created_at timestamptz not null default now()
);
create table article_checklists (
 article_id uuid primary key references articles, checks boolean[] not null check(cardinality(checks)=9)
);
create table published_articles (
 article_id uuid primary key references articles, slug text unique not null,
 snapshot jsonb not null, published_at timestamptz not null, updated_at timestamptz not null
);
create index published_articles_date on published_articles(published_at desc,slug);
create index published_articles_category on published_articles((snapshot->>'category'),published_at desc);
create table corrections (
 id bigint generated always as identity primary key, article_id uuid not null references articles,
 kind text not null check(kind in ('layout','wording','update','correction')),
 description text not null, created_at timestamptz not null default now()
);
create table reader_feedback (
 id uuid primary key default gen_random_uuid(), article_slug text, kind text not null,
 email text, message text not null check(length(message) between 10 and 5000),
 state text not null default 'pending' check(state in ('pending','answered','closed')),
 response text, created_at timestamptz not null default now()
);
create table feedback_limits (fingerprint text primary key, window_start timestamptz not null, hits int not null);
create table policy_versions (
 id bigint generated always as identity primary key, policy_id uuid not null,
 snapshot jsonb not null, actor uuid, created_at timestamptz not null default now()
);
create table media_assets (
 id uuid primary key default gen_random_uuid(), path text not null unique, title text not null,
 alt text not null, credit text not null, created_at timestamptz not null default now()
);

-- Editorial reference records share version-independent metadata.
do $migration$
declare item record;
begin
 for item in select * from (values
 ('research_projects','research',false),('research_notes','research',false),('sources','research',false),
 ('claims','verify',false),('evidence','verify',false),('fact_checks','verify',false),
 ('media_comparisons','research',false),('media_comparison_entries','research',false),('timeline_events','research',false),
 ('profiles','configure',true),('categories','configure',true),('tags','configure',true),('topics','configure',true),
 ('policy_pages','configure',true),('financial_reports','configure',true),
 ('site_settings','configure',true),('navigation_items','configure',true),('homepage_sections','configure',true)
 ) as entries(name,cap,public_read)
 loop
  execute format('create table %I (id uuid primary key default gen_random_uuid(), slug text not null unique check(slug ~ ''^[a-z0-9]+(-[a-z0-9]+)*$''), title text not null check(length(title) between 1 and 300), fields jsonb not null default ''{}'' check(jsonb_typeof(fields)=''object''), status text not null default ''draft'' check(status in (''draft'',''published'',''archived'')), updated_at timestamptz not null default now())',item.name);
  execute format('alter table %I enable row level security',item.name);
  execute format('revoke all on %I from anon, authenticated',item.name);
  execute format('grant select,insert,update on %I to authenticated',item.name);
  execute format('create policy staff_read on %I for select to authenticated using (allows(%L))',item.name,item.cap);
  execute format('create policy staff_insert on %I for insert to authenticated with check (allows(%L))',item.name,item.cap);
  execute format('create policy staff_update on %I for update to authenticated using (allows(%L)) with check (allows(%L))',item.name,item.cap,item.cap);
  if item.public_read then
   execute format('grant select on %I to anon',item.name);
   execute format('create policy public_read on %I for select to anon,authenticated using (status=''published'')',item.name);
  end if;
  execute format('create trigger audit after insert or update on %I for each row execute function audit_write()',item.name);
 end loop;
end $migration$;

create table article_authors (article_id uuid references articles,profile_id uuid references profiles, primary key(article_id,profile_id));
create table article_tags (article_id uuid references articles,tag_id uuid references tags, primary key(article_id,tag_id));
create table topic_articles (topic_id uuid references topics,article_id uuid references articles,position int not null default 0,primary key(topic_id,article_id));
create table research_sources (project_id uuid references research_projects,source_id uuid references sources,primary key(project_id,source_id));
create table article_sources (article_id uuid references articles,source_id uuid references sources,primary key(article_id,source_id));
create table claim_evidence (claim_id uuid references claims,evidence_id uuid references evidence,primary key(claim_id,evidence_id));

create function record_policy_version() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 insert into policy_versions(policy_id,snapshot,actor) values(new.id,to_jsonb(new),auth.uid());
 return new;
end; $$;
create trigger policy_history after insert or update on policy_pages for each row execute function record_policy_version();

do $migration$
declare name text;
begin
 foreach name in array array['roles','permissions','role_permissions','user_roles','audit_logs','articles','article_versions','article_reviews','article_checklists','published_articles','corrections','reader_feedback','feedback_limits','policy_versions','media_assets','article_authors','article_tags','topic_articles','research_sources','article_sources','claim_evidence']
 loop
  execute format('alter table %I enable row level security',name);
  execute format('revoke all on %I from anon, authenticated',name);
 end loop;
end $migration$;
grant select on roles,permissions,role_permissions,user_roles,audit_logs,articles,article_versions,article_reviews,article_checklists,
 reader_feedback,policy_versions,media_assets to authenticated;
grant select on published_articles, corrections to anon,authenticated;
create policy published_read on published_articles for select using(true);
create policy correction_read on corrections for select using(exists(select 1 from published_articles p where p.article_id=corrections.article_id));
create policy role_read on roles for select using(allows('accounts'));
create policy permission_read on permissions for select using(allows('accounts'));
create policy role_permission_read on role_permissions for select using(allows('accounts'));
create policy account_read on user_roles for select using(allows('accounts'));
create policy audit_read on audit_logs for select using(allows('export'));
create policy article_read on articles for select using(allows('review') or allows('publish') or (allows('articles') and owner_id=auth.uid()));
create policy versions_read on article_versions for select using(exists(select 1 from articles a where a.id=article_id));
create policy reviews_read on article_reviews for select using(exists(select 1 from articles a where a.id=article_id));
create policy checks_read on article_checklists for select using(exists(select 1 from articles a where a.id=article_id));
create policy policy_history_read on policy_versions for select using(allows('configure'));
create policy feedback_read on reader_feedback for select using(allows('feedback'));
create policy media_read on media_assets for select using(allows('media'));
grant insert on media_assets to authenticated;
create policy media_insert on media_assets for insert with check(allows('media'));
create trigger accounts_audit after insert or delete on user_roles for each row execute function audit_write();
create trigger articles_audit after insert or update on articles for each row execute function audit_write();
create trigger feedback_audit after update on reader_feedback for each row execute function audit_write();
create trigger assets_audit after insert on media_assets for each row execute function audit_write();

create function save_article(target uuid, expected uuid, article_slug text, content jsonb, checks boolean[])
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare current_article articles;
begin
 if not allows('articles') then raise exception 'Permission denied'; end if;
 if target is null then
  insert into articles(slug,draft,checklist) values(article_slug,content,checks) returning * into current_article;
 else
  select * into current_article from articles where id=target for update;
  if not found or (current_article.owner_id<>auth.uid() and not allows('review')) then raise exception 'Permission denied'; end if;
  if expected is distinct from current_article.edit_token then raise exception 'Concurrent modification'; end if;
  if current_article.status in ('InReview','Approved','Scheduled','Archived') then raise exception 'Article locked'; end if;
  if current_article.first_published_at is not null and article_slug<>current_article.slug then raise exception 'Published URL is immutable'; end if;
  update articles set slug=article_slug,draft=content,checklist=checks,updated_at=now(),edit_token=gen_random_uuid(),
    status=case when status='Published' then 'RevisionRequired'::article_status else status end
  where id=target returning * into current_article;
 end if;
 insert into article_checklists values(current_article.id,checks) on conflict(article_id) do update set checks=excluded.checks;
 insert into article_versions(article_id,snapshot,actor,reason,kind) values(current_article.id,content,auth.uid(),'儲存草稿','save');
 return jsonb_build_object('id',current_article.id,'token',current_article.edit_token);
end; $$;

create function publication(target uuid, reason text, kind text) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare a articles;
begin
 select * into strict a from articles where id=target for update;
 if a.status not in ('Approved','Scheduled') or a.approved_by is null or not coalesce(true=all(a.checklist),false)
 or length(trim(coalesce(a.draft->>'title','')))=0
 or a.draft->'body'->>'type' is distinct from 'doc' then raise exception 'Incomplete editorial review'; end if;
 if a.first_published_at is not null then
  if kind not in ('layout','wording','update','correction') or length(trim(reason))<5 then raise exception 'Correction reason required'; end if;
  insert into corrections(article_id,kind,description) values(target,kind,reason);
 end if;
 insert into published_articles values(a.id,a.slug,a.draft,coalesce(a.first_published_at,now()),now())
 on conflict(article_id) do update set snapshot=excluded.snapshot,updated_at=excluded.updated_at;
 insert into article_versions(article_id,snapshot,actor,reason,kind) values(a.id,a.draft,auth.uid(),reason,kind);
 update articles set status='Published',first_published_at=coalesce(first_published_at,now()),scheduled_at=null,edit_token=gen_random_uuid() where id=target;
end; $$;

create function transition_article(target uuid, expected uuid, next_state article_status, reason text, schedule_at timestamptz, revision_kind text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare a articles; allowed boolean; solo boolean;
begin
 select * into a from articles where id=target for update;
 if not found or expected is distinct from a.edit_token then raise exception 'Missing or changed article'; end if;
 allowed := case next_state
 when 'Researching' then a.status in ('Draft','RevisionRequired') and allows('articles') and (a.owner_id=auth.uid() or allows('review'))
 when 'FactChecking' then a.status='Researching' and allows('articles') and (a.owner_id=auth.uid() or allows('review'))
 when 'InReview' then a.status in ('Draft','Researching','FactChecking','RevisionRequired') and allows('articles') and (a.owner_id=auth.uid() or allows('review'))
 when 'Approved' then a.status='InReview' and allows('review')
 when 'RevisionRequired' then a.status in ('InReview','Approved','Scheduled') and allows('review')
 when 'Scheduled' then a.status='Approved' and a.first_published_at is null and schedule_at>now() and allows('publish')
 when 'Published' then a.status='Approved' and allows('publish')
 when 'Archived' then a.status in ('Published','Draft','RevisionRequired') and allows('publish')
 when 'Draft' then a.status='Archived' and allows('publish')
 else false end;
 if allowed is distinct from true then raise exception 'Invalid transition'; end if;
 if next_state in ('Approved','RevisionRequired') then
  select count(distinct user_id)=1 into solo from user_roles;
  if next_state='Approved' and a.owner_id=auth.uid() and not solo then raise exception 'Independent review required'; end if;
  insert into article_reviews(article_id,reviewer,self_review,decision,reason) values(target,auth.uid(),a.owner_id=auth.uid(),next_state,reason);
 end if;
 if next_state='Published' then
  perform publication(target,reason,case when a.first_published_at is null then 'publish' else revision_kind end);
  return;
 end if;
 if next_state='Archived' then delete from published_articles where article_id=target; end if;
 update articles set status=next_state,scheduled_at=case when next_state='Scheduled' then schedule_at end,
 approved_by=case when next_state='Approved' then auth.uid() when next_state='Scheduled' then approved_by else null end,
 edit_token=gen_random_uuid(),updated_at=now() where id=target;
end; $$;

create function publish_due() returns int language plpgsql security definer set search_path=public,pg_temp as $$
declare a articles; result int:=0;
begin
 for a in select * from articles where status='Scheduled' and scheduled_at<=now() order by scheduled_at for update skip locked limit 50 loop
  begin
   perform publication(a.id,'排程發布','scheduled');
   result:=result+1;
  exception when others then
   update articles set status='RevisionRequired',scheduled_at=null,approved_by=null,edit_token=gen_random_uuid() where id=a.id;
   insert into audit_logs(action,entity,entity_id) values('schedule_failed','articles',a.id::text);
  end;
 end loop;
 return result;
end; $$;

create function assign_role(target uuid, requested text, remove_role boolean) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if auth.jwt()->>'aal' is distinct from 'aal2' or not exists(select 1 from user_roles where user_id=auth.uid() and role='Owner')
 or requested='Owner' then raise exception 'Owner access required'; end if;
 if remove_role then delete from user_roles where user_id=target and role=requested;
 else insert into user_roles values(target,requested) on conflict do nothing; end if;
end; $$;

create function submit_feedback(fingerprint text, slug text, topic text, address text, body text) returns boolean
language plpgsql security definer set search_path=public,pg_temp as $$
declare count_hits int;
begin
 insert into feedback_limits values(fingerprint,now(),1) on conflict on constraint feedback_limits_pkey do update
 set hits=case when feedback_limits.window_start < now()-interval '15 minutes' then 1 else feedback_limits.hits+1 end,
 window_start=case when feedback_limits.window_start < now()-interval '15 minutes' then now() else feedback_limits.window_start end
 returning hits into count_hits;
 if count_hits>5 then return false; end if;
 if slug is not null and not exists(select 1 from published_articles where published_articles.slug=submit_feedback.slug) then return false; end if;
 insert into reader_feedback(article_slug,kind,email,message) values(slug,topic,address,body);
 return true;
end; $$;
create function resolve_feedback(target uuid, next_state text, reply text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if not allows('feedback') then raise exception 'Permission denied'; end if;
 update reader_feedback set state=next_state,response=reply where id=target;
end; $$;
revoke execute on function allows(text),audit_write(),record_policy_version(),save_article(uuid,uuid,text,jsonb,boolean[]),
 publication(uuid,text,text),transition_article(uuid,uuid,article_status,text,timestamptz,text),publish_due(),
 assign_role(uuid,text,boolean),submit_feedback(text,text,text,text,text),resolve_feedback(uuid,text,text) from public,anon,authenticated;
grant execute on function allows(text),save_article(uuid,uuid,text,jsonb,boolean[]),
 transition_article(uuid,uuid,article_status,text,timestamptz,text),assign_role(uuid,text,boolean),
 resolve_feedback(uuid,text,text) to authenticated;
grant execute on function submit_feedback(text,text,text,text,text),publish_due() to service_role;
commit;
