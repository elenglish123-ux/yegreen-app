-- 예그린 앱 휴대폰 알림 (2026-12-10, 2026-12-17 보안 2단계): 알림이 생기면 push 함수 부르기 + 토요일 섬김 알림
-- 먼저 schema.sql, Edge Functions 의 push 함수(Verify JWT 끔)와 비밀 VAPID_PUBLIC·VAPID_PRIVATE 가 있어야 함.
create extension if not exists pg_net;
create extension if not exists pg_cron;
-- 함수가 새 키(service_role)로 docs 를 읽고 쓰게 (2026-12-10, 이게 없으면 permission denied)
grant select, insert, update, delete on public.docs to service_role;

-- 1) 알림 함수 열쇠: 데이터베이스가 스스로 만들고, 앱·교인은 볼 수 없는 보관함에 둠 (아무도 값을 옮겨 적지 않음)
create schema if not exists yg_private;
revoke all on schema yg_private from public, anon, authenticated;
create table if not exists yg_private.keys (name text primary key, value text not null);
alter table yg_private.keys enable row level security;
revoke all on yg_private.keys from public, anon, authenticated;
insert into yg_private.keys values ('push', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing;

create or replace function public.yg_push_ok(k text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from yg_private.keys where name = 'push' and value = k)
$$;
revoke all on function public.yg_push_ok(text) from public, anon, authenticated;
grant execute on function public.yg_push_ok(text) to service_role;

create or replace function public.yg_push_call(b jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://twxdxnqljomujuddjzfr.supabase.co/functions/v1/push',
    body := b,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-yg-key', (select value from yg_private.keys where name = 'push')));
end $$;
revoke all on function public.yg_push_call(jsonb) from public, anon, authenticated;

create or replace function public.yg_notice_push() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.yg_push_call(jsonb_build_object('id', new.id));
  return new;
end $$;
create or replace function public.yg_reply_push() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if jsonb_array_length(coalesce(new.data->'comments', '[]'::jsonb)) > jsonb_array_length(coalesce(old.data->'comments', '[]'::jsonb)) then
    perform public.yg_push_call(jsonb_build_object('reply', new.id));
  end if;
  return new;
end $$;
select cron.schedule('yg-serve-remind', '0 1 * * 6', $c$select public.yg_push_call('{"cron":"serve"}'::jsonb)$c$);

-- 2) 휴대폰 알림 주소: 구글·애플·모질라·마이크로소프트만, 한 사람 20대까지
create or replace function public.yg_push_check() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.data->'sub'->>'endpoint', '') !~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/' then
    raise exception 'bad-endpoint' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' and (select count(*) from public.docs where col = 'push' and id <> new.id and data->>'uid' = new.data->>'uid') >= 20 then
    raise exception 'too-many-devices' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists yg_push_check on public.docs;
create trigger yg_push_check before insert or update on public.docs
  for each row when (new.col = 'push') execute function public.yg_push_check();


drop trigger if exists yg_notice_push on public.docs;
create trigger yg_notice_push after insert on public.docs
  for each row when (new.col = 'notices') execute function public.yg_notice_push();
drop trigger if exists yg_reply_push on public.docs;
create trigger yg_reply_push after update on public.docs
  for each row when (new.col = 'pastorNotes') execute function public.yg_reply_push();
