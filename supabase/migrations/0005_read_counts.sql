begin;
create table article_read_counts (
 day date not null,
 article_id uuid references articles,
 reads bigint not null check(reads>0),
 primary key(day,article_id)
);
alter table article_read_counts enable row level security;
revoke all on article_read_counts from anon,authenticated;
grant select on article_read_counts to authenticated;
create policy editorial_read_counts on article_read_counts for select using(allows('export'));

create function record_article_read(target_slug text) returns void language plpgsql
security definer set search_path=public,pg_temp as $$
begin
 insert into article_read_counts(day,article_id,reads)
 select (now() at time zone 'Asia/Taipei')::date,p.article_id,1 from published_articles p where p.slug=target_slug
 on conflict(day,article_id) do update set reads=article_read_counts.reads+1;
end; $$;
revoke execute on function record_article_read(text) from public,anon,authenticated;
grant execute on function record_article_read(text) to service_role;
create function editorial_read_totals() returns table(day date,reads bigint)
language sql stable set search_path=public,pg_temp as $$
 select c.day,sum(c.reads)::bigint from article_read_counts c
 where c.day >= (now() at time zone 'Asia/Taipei')::date - 6
 group by c.day order by c.day desc;
$$;
revoke execute on function editorial_read_totals() from public,anon;
grant execute on function editorial_read_totals() to authenticated;
commit;
