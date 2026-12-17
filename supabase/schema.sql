-- 예그린교회 앱·홈페이지 서버 (수파베이스) — 2026-11-22
-- 수파베이스 대시보드 › SQL Editor 에 이 파일 전체를 붙여 넣고 Run 한 번.
-- 구조: 문서 하나 = docs 표의 한 줄 (col = 묶음 이름, id, data = 내용 JSON)
-- 원칙: 승인된 교인만 읽기 / 「목사님께만」 글은 쓴 사람과 담임목사만 / 목장 글은 그 목장만
--       나만의 기도 공간·나만 보기 감사일기는 서버에 아예 올라오지 않음
--       홈페이지용 내용(col = 'site')은 누구나 읽고 관리자만 고침
-- 쓰기는 전부 yg_write() 함수 하나로만 (표에 직접 쓰기는 막음) → 함수 안에서 권한을 확인한다.
-- 첫 담임목사·간사 계정: 가입한 뒤 Table Editor › docs 에서 그 사람 members 줄의 data 에
--   "status":"approved", "role":"pastor"(또는 "admin") 으로 직접 고친다.

create table if not exists public.docs (
  col text not null,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);
create index if not exists docs_col_idx on public.docs (col);
alter table public.docs enable row level security;
alter table public.docs replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; end $$;

-- ---------- 나에 대한 정보 (보안 규칙 안에서 씀) ----------
create or replace function public.yg_me() returns jsonb
language sql stable security definer set search_path = public as $$
  select data from public.docs where col = 'members' and id = auth.uid()::text
$$;
create or replace function public.yg_approved() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.yg_me()->>'status' = 'approved', false)
$$;
create or replace function public.yg_role() returns text
language sql stable security definer set search_path = public as $$
  select case when public.yg_approved() then coalesce(public.yg_me()->>'role', 'member') else '' end
$$;
create or replace function public.yg_group() returns text
language sql stable security definer set search_path = public as $$
  select coalesce(public.yg_me()->>'group', '')
$$;
-- 큐티 모임 식구인지 (목장과 따로, 관리자가 정함) (2026-11-25)
create or replace function public.yg_qt() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((public.yg_me()->>'qt')::boolean, false)
$$;

-- 소그룹 (새신자반·목자학교·선교회 등, 목장과 따로 여러 개) (2026-11-27)
create or replace function public.yg_in_sg(name text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.yg_approved() and ((public.yg_me()->'sgs') ? name   -- 식구이거나
    or exists (select 1 from public.docs where col = 'sgroups' and id = name and data->>'leaderUid' = auth.uid()::text)), false)   -- 담당자 (2026-12-09)
$$;
create or replace function public.yg_sg_leader(name text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.yg_approved() and exists (select 1 from public.docs where col = 'sgroups' and id = name and data->>'leaderUid' = auth.uid()::text)
$$;

-- 우리 목장 식구는 이름·역할·목장만 (가입 메모·신청 시각은 본인과 목사님·관리자만)
create or replace function public.yg_group_people() returns table (id text, data jsonb)
language sql stable security definer set search_path = public as $$
  select d.id, jsonb_build_object('name', d.data->'name', 'role', d.data->'role', 'group', d.data->'group', 'status', d.data->'status')
  from public.docs d
  where d.col = 'members' and public.yg_approved() and public.yg_group() <> ''
    and d.data->>'status' = 'approved' and d.data->>'group' = public.yg_group()
$$;
revoke all on function public.yg_group_people() from public, anon;
grant execute on function public.yg_group_people() to authenticated;

-- ---------- 읽기 규칙 ----------
drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select using (
  case col
    when 'site' then true
    when 'members' then id = auth.uid()::text or public.yg_role() in ('admin', 'pastor')   -- 목장 식구 이름은 yg_group_people() 로 (2026-12-17)
    when 'memberPhones' then id = auth.uid()::text or public.yg_role() in ('admin', 'pastor')
    when 'posts' then public.yg_role() in ('admin', 'pastor')
      or (public.yg_approved() and (data->>'scope' = 'all'
          or (data->>'scope' = 'group' and data->>'group' = public.yg_group())
          or (data->>'scope' = 'qt' and public.yg_qt())
          or (data->>'scope' = 'sg' and public.yg_in_sg(data->>'group'))))
    when 'pastorNotes' then public.yg_role() = 'pastor'
      or (public.yg_approved() and data->>'uid' = auth.uid()::text)
    when 'notices' then public.yg_role() in ('admin', 'pastor')
      or (public.yg_approved() and (data->>'to' = 'all' or data->>'to' = public.yg_group()
          or (data->>'to' = 'leader:' || public.yg_group() and public.yg_role() = 'leader')   -- 목자님만 (2026-11-25)
          or (data->>'to' like 'sg:%' and public.yg_in_sg(substr(data->>'to', 4)))))
    when 'newcomers' then public.yg_role() in ('admin', 'pastor')
    when 'groups' then public.yg_approved()
    when 'sgroups' then public.yg_approved()
    when 'lessons' then public.yg_role() in ('admin', 'pastor') or public.yg_in_sg(data->>'sg')
    when 'answers' then public.yg_role() in ('admin', 'pastor') or data->>'uid' = auth.uid()::text
      or public.yg_sg_leader(data->>'sg')
    when 'missionNews' then public.yg_approved()
    when 'family' then public.yg_approved()   -- 교우 동정 (2026-11-26)
    when 'board' then public.yg_approved()   -- 게시판 (2026-12-18)
    when 'challenges' then public.yg_approved()
    when 'settings' then public.yg_approved()
    when 'reads' then public.yg_approved()
    when 'push' then data->>'uid' = auth.uid()::text   -- 휴대폰 알림 구독: 내 것만 (2026-12-10)
    else false
  end
);
-- 직접 쓰기는 정책이 없으니 모두 막힘 (yg_write 만 씀)

-- ---------- 고치기 도구: 점 경로·배열 넣기/빼기·숫자 더하기·지우기 ----------
-- patch 예: {"text":"..."} / {"rsvp.u1": true} / {"reactors":{"__op":"union","v":["u1"]}}
--           {"n":{"__op":"inc","v":1}} / {"rsvp.u1":{"__op":"del"}}
create or replace function public.yg_apply(old jsonb, patch jsonb) returns jsonb
language plpgsql immutable as $$
declare
  res jsonb := coalesce(old, '{}'::jsonb);
  k text; v jsonb; path text[]; cur jsonb; op text; x jsonb; i int;
begin
  for k, v in select * from jsonb_each(coalesce(patch, '{}'::jsonb)) loop
    path := string_to_array(k, '.');
    for i in 1 .. array_length(path, 1) - 1 loop
      if jsonb_typeof(res #> path[1:i]) is distinct from 'object' then
        res := jsonb_set(res, path[1:i], '{}'::jsonb, true);
      end if;
    end loop;
    cur := res #> path;
    op := case when jsonb_typeof(v) = 'object' then v->>'__op' end;
    if op = 'union' then
      cur := case when jsonb_typeof(cur) = 'array' then cur else '[]'::jsonb end;
      for x in select * from jsonb_array_elements(v->'v') loop
        if not exists (select 1 from jsonb_array_elements(cur) e where e = x) then
          cur := cur || jsonb_build_array(x);
        end if;
      end loop;
      res := jsonb_set(res, path, cur, true);
    elsif op = 'remove' then
      select coalesce(jsonb_agg(e), '[]'::jsonb) into cur
        from jsonb_array_elements(case when jsonb_typeof(cur) = 'array' then cur else '[]'::jsonb end) e
        where not exists (select 1 from jsonb_array_elements(v->'v') y where y = e);
      res := jsonb_set(res, path, cur, true);
    elsif op = 'inc' then
      res := jsonb_set(res, path, to_jsonb(coalesce((cur #>> '{}')::numeric, 0) + (v->>'v')::numeric), true);
    elsif op = 'del' then
      res := res #- path;
    else
      res := jsonb_set(res, path, v, true);
    end if;
  end loop;
  return res;
end $$;

-- 바뀐 칸 이름들
create or replace function public.yg_changed(a jsonb, b jsonb) returns text[]
language sql immutable as $$
  select coalesce(array_agg(k), '{}') from (
    select k from jsonb_object_keys(coalesce(a, '{}'::jsonb) || coalesce(b, '{}'::jsonb)) k
    where (a->k) is distinct from (b->k)
  ) t
$$;
create or replace function public.yg_only(a jsonb, b jsonb, keys text[]) returns boolean
language sql immutable as $$ select public.yg_changed(a, b) <@ keys $$;
create or replace function public.yg_str(v jsonb, maxlen int) returns boolean
language sql immutable as $$ select jsonb_typeof(v) = 'string' and char_length(v #>> '{}') <= maxlen $$;
-- 배열 a 에만 있는 것들
create or replace function public.yg_minus(a jsonb, b jsonb) returns jsonb
language sql immutable as $$
  select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(coalesce(a, '[]'::jsonb)) e
  where not exists (select 1 from jsonb_array_elements(coalesce(b, '[]'::jsonb)) y where y = e)
$$;

-- ---------- 칸 확인 도구 (보안 1단계, 2026-12-17) ----------
-- 비어 있거나, 정해진 길이 안의 글자인지
create or replace function public.yg_opt(v jsonb, maxlen int) returns boolean
language sql immutable as $$ select v is null or jsonb_typeof(v) = 'null' or (jsonb_typeof(v) = 'string' and char_length(v #>> '{}') <= maxlen) $$;
-- 글(posts·pastorNotes)을 새로 쓸 때 모든 칸이 정해진 형식인지
create or replace function public.yg_post_ok(n jsonb) returns boolean
language plpgsql immutable as $$
declare x jsonb; v jsonb := n->'vow';
begin
  if not (public.yg_changed('{}'::jsonb, n) <@ array['uid','author','cat','scope','group','text','diary','head','verse','vow','img','qday','vid','week','lead','items','common','notice','reactors','comments','hidden','ts']) then return false; end if;
  if coalesce(n->>'cat', '') not in ('grace','thanks','pray','group','word','qt','gpray','qa') then return false; end if;
  if not (public.yg_opt(n->'group', 40) and public.yg_opt(n->'diary', 40) and public.yg_opt(n->'head', 20) and public.yg_opt(n->'verse', 40)
      and public.yg_opt(n->'img', 200000) and public.yg_opt(n->'qday', 10) and public.yg_opt(n->'vid', 20) and public.yg_opt(n->'week', 10)
      and public.yg_opt(n->'lead', 20) and public.yg_opt(n->'common', 200)) then return false; end if;
  if coalesce(jsonb_typeof(n->'notice'), 'boolean') <> 'boolean' or coalesce(jsonb_typeof(n->'hidden'), 'boolean') <> 'boolean' then return false; end if;
  if coalesce(n->'reactors', '[]'::jsonb) <> '[]'::jsonb or coalesce(n->'comments', '[]'::jsonb) <> '[]'::jsonb then return false; end if;
  if n->'items' is not null then
    if jsonb_typeof(n->'items') <> 'array' or jsonb_array_length(n->'items') > 40 then return false; end if;
    for x in select * from jsonb_array_elements(n->'items') loop
      if jsonb_typeof(x) <> 'object' or not (public.yg_changed('{}'::jsonb, x) <@ array['n','t'] and public.yg_opt(x->'n', 20) and public.yg_opt(x->'t', 150)) then return false; end if;
    end loop;
  end if;
  if v is not null and jsonb_typeof(v) <> 'null' then   -- 기도 챌린지: 일수·분은 숫자만
    if jsonb_typeof(v) <> 'object' or not (public.yg_changed('{}'::jsonb, v) <@ array['kind','name','days','mins','start']) then return false; end if;
    if coalesce(v->>'kind', '') not in ('vow','thanks','morning','word','custom') or not public.yg_opt(v->'name', 20) then return false; end if;
    if jsonb_typeof(v->'days') is distinct from 'number' or jsonb_typeof(v->'mins') is distinct from 'number' then return false; end if;
    if (v->>'days')::numeric not between 1 and 365 or (v->>'mins')::numeric not between 0 and 600
      or (v->>'days')::numeric % 1 <> 0 or (v->>'mins')::numeric % 1 <> 0 then return false; end if;
    if coalesce(v->>'start', '') !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
  end if;
  return true;
end $$;
-- 아멘(내 것 하나만 넣고 빼기)과 댓글(끝에 내 것 하나만 더하기)
create or replace function public.yg_social_ok(o jsonb, n jsonb, u text) returns boolean
language plpgsql immutable as $$
declare oc int; nc int; i int; c jsonb;
begin
  if (o->'reactors') is distinct from (n->'reactors') then
    if jsonb_typeof(n->'reactors') is distinct from 'array' then return false; end if;
    if exists (select 1 from jsonb_array_elements(public.yg_minus(n->'reactors', o->'reactors') || public.yg_minus(o->'reactors', n->'reactors')) e where (e #>> '{}') is distinct from u) then return false; end if;
    if (select count(*) from jsonb_array_elements_text(n->'reactors') e where e = u) > 1
      or jsonb_array_length(n->'reactors') > coalesce(jsonb_array_length(o->'reactors'), 0) + 1 then return false; end if;
  end if;
  if (o->'comments') is distinct from (n->'comments') then
    if jsonb_typeof(n->'comments') is distinct from 'array' then return false; end if;
    oc := coalesce(jsonb_array_length(o->'comments'), 0); nc := jsonb_array_length(n->'comments');
    if nc <> oc + 1 or nc > 500 then return false; end if;
    for i in 0 .. oc - 1 loop
      if (o->'comments'->i) is distinct from (n->'comments'->i) then return false; end if;
    end loop;
    c := n->'comments'->oc;
    if c->>'uid' is distinct from u or not public.yg_str(c->'text', 1000) or btrim(c->>'text') = '' then return false; end if;
  end if;
  return true;
end $$;

-- ---------- 쓰기 규칙 ----------
create or replace function public.yg_can(kind text, c text, id text, o jsonb, n jsonb) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare
  u text := auth.uid()::text;
  role text := public.yg_role();
  g text := public.yg_group();
  ok boolean := role <> '';                       -- 승인된 교인
  staff boolean := role in ('admin', 'pastor');
  leader boolean := role in ('leader', 'admin', 'pastor');
  pastor boolean := role = 'pastor';
begin
  if c = 'members' then
    if kind = 'create' then
      return u is not null and id = u and n->>'status' = 'pending' and n->>'role' = 'member'
        and coalesce(n->>'group', '') = '' and public.yg_str(n->'name', 20) and btrim(n->>'name') <> ''
        and public.yg_changed('{}'::jsonb, n) <@ array['name', 'group', 'wantGroup', 'memo', 'status', 'role', 'ts', 'agreedAt']   -- 큐티 식구 등은 스스로 못 정함 (2026-12-17)
        and public.yg_opt(n->'wantGroup', 40) and public.yg_opt(n->'memo', 100);
    elsif kind = 'update' then
      return staff and ((o->'role') is not distinct from (n->'role') or pastor)
        and (coalesce(o->>'role', '') <> 'pastor' or pastor)
        and public.yg_only(o, n, array['status', 'role', 'group', 'approvedAt', 'qt', 'sgs'])
        and coalesce(n->>'role', 'member') in ('member', 'leader', 'admin', 'pastor')
        and coalesce(n->>'status', '') in ('pending', 'approved', 'denied', 'removed') and public.yg_opt(n->'group', 40);
    else return pastor; end if;

  elsif c = 'memberPhones' then
    return kind = 'create' and u is not null and id = u and public.yg_changed('{}'::jsonb, n) = array['phone']
      and n->>'phone' ~ '^01[0-9]{8,9}$'
      and exists (select 1 from auth.users a where a.id::text = u and split_part(a.email, '@', 1) = n->>'phone');   -- 로그인한 번호와 같은 번호만 (2026-12-17)

  elsif c = 'posts' then
    if kind = 'create' then
      return ok and public.yg_post_ok(n) and n->>'uid' = u and n->>'scope' in ('all', 'group', 'qt', 'sg')
        and (n->>'scope' = 'all' or (n->>'scope' = 'group' and g <> '' and n->>'group' = g) or (n->>'scope' = 'qt' and public.yg_qt())
             or (n->>'scope' = 'sg' and (staff or public.yg_in_sg(n->>'group'))))   -- 목사님·관리자는 어느 소모임에도 (2026-12-09)
        and public.yg_str(n->'text', case when n->>'cat' in ('qt', 'gpray') then 3000 else 1000 end)   -- 필사·목장 기도제목은 길게 (2026-11-25)
        and coalesce(jsonb_array_length(n->'reactors'), 0) = 0
        and coalesce(jsonb_array_length(n->'comments'), 0) = 0
        and coalesce((n->>'hidden')::boolean, false) = false
        and (coalesce((n->>'notice')::boolean, false) = false or staff);
    elsif kind = 'update' then
      if not (staff or (ok and (o->>'scope' = 'all' or (o->>'scope' = 'group' and o->>'group' = g) or (o->>'scope' = 'qt' and public.yg_qt())
                      or (o->>'scope' = 'sg' and public.yg_in_sg(o->>'group'))))) then return false; end if;
      -- 관리자도 남의 글 내용은 못 고침: 숨기기·다시 보이기·지우기만 (2026-12-17)
      if not public.yg_only(o, n, array['reactors', 'comments', 'hidden', 'answered']) then return false; end if;
      -- 기도 「응답됐어요」: 쓴 사람만 (2026-11-25)
      if (o->'answered') is distinct from (n->'answered') and (o->>'uid' is distinct from u or jsonb_typeof(n->'answered') is distinct from 'number') then return false; end if;
      if not public.yg_social_ok(o, n, u) then return false; end if;
      -- 신고: 숨기기만 (다시 보이기는 관리자)
      if (o->'hidden') is distinct from (n->'hidden') and (jsonb_typeof(n->'hidden') is distinct from 'boolean' or not (staff or (n->>'hidden')::boolean)) then return false; end if;
      return true;
    else return staff or (ok and o->>'uid' = u); end if;

  elsif c = 'pastorNotes' then
    if kind = 'create' then return ok and public.yg_post_ok(n) and n->>'uid' = u and public.yg_str(n->'text', 1000);
    elsif kind = 'update' then   -- 목사님 답글은 아무도 바꾸거나 지울 수 없음 (2026-12-17)
      return (pastor or (ok and o->>'uid' = u)) and public.yg_only(o, n, array['reactors', 'comments', 'answered'])
        and ((o->'answered') is not distinct from (n->'answered') or (o->>'uid' = u and jsonb_typeof(n->'answered') = 'number'))
        and public.yg_social_ok(o, n, u);
    else return pastor or (ok and o->>'uid' = u); end if;

  elsif c = 'groups' then
    if kind in ('create', 'delete') then return staff; end if;
    if not (staff or (ok and g = id)) then return false; end if;
    if not (public.yg_opt(n->'name', 40) and public.yg_opt(n->'leader', 40) and public.yg_opt(n->'meeting', 200)) then return false; end if;
    if (o->'rsvp') is distinct from (n->'rsvp') and not (leader and n->'rsvp' = '{}'::jsonb) then   -- 참석: 내 칸에 참/거짓만 (모임을 새로 올리면 모두 비움)
      if jsonb_typeof(n->'rsvp') is distinct from 'object' or not (public.yg_changed(o->'rsvp', n->'rsvp') <@ array[u])
        or coalesce(jsonb_typeof(n->'rsvp'->u), 'boolean') <> 'boolean' then return false; end if;
    end if;
    return public.yg_only(o, n, case when staff then array['name', 'leader', 'meeting', 'rsvp'] when leader then array['meeting', 'rsvp'] else array['rsvp'] end);

  elsif c = 'sgroups' then
    return staff;

  elsif c = 'lessons' then
    if kind <> 'delete' and not (public.yg_str(n->'title', 40) and public.yg_opt(n->'note', 200) and public.yg_opt(n->'url', 300)
      and coalesce(n->>'url', '') ~ '^(https://[^[:space:]"''<>]+)?$'   -- 영상 링크는 https 만 (2026-12-17)
      and public.yg_changed('{}'::jsonb, n) <@ array['sg', 'no', 'title', 'url', 'note', 'qs', 'ts', 'by']) then return false; end if;
    if kind = 'create' then return (staff or public.yg_sg_leader(n->>'sg'));
    elsif kind = 'update' then return (staff or public.yg_sg_leader(o->>'sg')) and (o->'sg') is not distinct from (n->'sg');
    else return staff or public.yg_sg_leader(o->>'sg'); end if;

  elsif c = 'answers' then
    -- 내 답변: 문서 번호 = 영상번호_내uid, 내 소그룹 것만. 담당자·목사님·관리자는 답글만 달 수 있음
    if kind <> 'delete' and (o->'a') is distinct from (n->'a') then
      if jsonb_typeof(n->'a') is distinct from 'array' or jsonb_array_length(n->'a') > 5
        or exists (select 1 from jsonb_array_elements(n->'a') e where not public.yg_str(e, 600)) then return false; end if;
    end if;
    if kind <> 'delete' and not (public.yg_opt(n->'reply', 300) and public.yg_changed('{}'::jsonb, n) <@ array['sg', 'lesson', 'uid', 'name', 'ts', 'a', 'watched', 'reply', 'replyBy', 'replyTs']) then return false; end if;
    if kind = 'create' then
      return ok and n->>'uid' = u and id = (n->>'lesson') || '_' || u and (staff or public.yg_in_sg(n->>'sg'))
        and (n->'reply') is null and (n->'replyBy') is null;
    elsif kind = 'update' then
      if ok and o->>'uid' = u and public.yg_only(o, n, array['a', 'watched', 'ts', 'name']) then return true; end if;
      return (staff or public.yg_sg_leader(o->>'sg')) and public.yg_only(o, n, array['reply', 'replyBy', 'replyTs']);
    else return staff or (ok and o->>'uid' = u); end if;

  elsif c = 'board' then   -- 게시판 (2026-12-18): 목사님·관리자만 올리고 지움. 올린 뒤에는 고정만 바꿈
    if not staff then return false; end if;
    if kind = 'delete' then return true; end if;
    if jsonb_typeof(n->'pin') is distinct from 'boolean' then return false; end if;
    if kind = 'update' then return public.yg_only(o, n, array['pin']); end if;
    return public.yg_changed('{}'::jsonb, n) <@ array['title', 'text', 'img', 'pin', 'ts']
      and public.yg_str(n->'title', 40) and btrim(n->>'title') <> '' and public.yg_opt(n->'text', 3000) and public.yg_opt(n->'img', 400000)
      and (coalesce(btrim(n->>'text'), '') <> '' or coalesce(n->>'img', '') <> '');

  elsif c in ('missionNews', 'family', 'challenges', 'settings', 'site') then
    return staff;

  elsif c = 'notices' then
    if kind = 'create' then
      return (staff or (leader and n->>'to' = g) or (n->>'to' like 'sg:%' and public.yg_sg_leader(substr(n->>'to', 4))))
        and public.yg_str(n->'title', 40) and public.yg_str(n->'body', 200) and public.yg_str(n->'to', 60) and public.yg_opt(n->'kind', 20)
        and public.yg_changed('{}'::jsonb, n) <@ array['kind', 'title', 'body', 'url', 'to', 'ts', 'by']
        and public.yg_str(n->'url', 200) and n->>'url' ~ '^#/[^[:space:]"<>]*$';   -- 앱 안의 화면만 열 수 있음 (2026-12-17)
    elsif kind = 'delete' then return staff;
    else return false; end if;

  elsif c = 'reads' then
    if kind = 'create' then return ok and n = '{"n":1}'::jsonb and id ~ '^\d{4}-\d{2}-\d{2}$';
    elsif kind = 'update' then
      return ok and public.yg_only(o, n, array['n'])
        and abs((n->>'n')::numeric - coalesce((o->>'n')::numeric, 0)) = 1 and (n->>'n')::numeric >= 0;
    else return false; end if;

  elsif c = 'push' then   -- 휴대폰 알림 구독 (2026-12-10): 승인된 교인이 내 기기 것만
    if kind in ('create', 'update') then
      return ok and n->>'uid' = u and id like u || '\_%' and public.yg_changed('{}'::jsonb, n) <@ array['uid', 'sub', 'ua', 'ts']
        and jsonb_typeof(n->'sub'->'endpoint') = 'string' and (n->'sub'->>'endpoint') like 'https://%';
    else return staff or o->>'uid' = u; end if;

  elsif c = 'newcomers' then
    if kind = 'create' then   -- 승인된 교인만 (2026-12-17)
      return ok and n->>'by' = u and public.yg_changed('{}'::jsonb, n) <@ array['name', 'phone', 'memo', 'ts', 'by']
        and public.yg_str(n->'name', 20) and public.yg_opt(n->'phone', 20) and public.yg_opt(n->'memo', 100);
    elsif kind = 'delete' then return staff;
    else return false; end if;
  end if;
  return false;
end $$;

-- ---------- 쓰기 함수 (앱은 이것만 부름) ----------
-- op: 'add' | 'set' | 'update' | 'del'
create or replace function public.yg_write(op text, p_col text, p_id text default null, p_patch jsonb default '{}'::jsonb, p_merge boolean default false)
returns text
language plpgsql security definer set search_path = public as $$
declare
  o jsonb; n jsonb; kind text; the_id text := p_id;
  u text := auth.uid()::text; nm text := coalesce(public.yg_me()->>'name', '');
  t bigint := floor(extract(epoch from clock_timestamp()) * 1000); k int; cap int;
begin
  if op = 'add' then
    the_id := replace(gen_random_uuid()::text, '-', '');
  elsif the_id is null or the_id = '' then
    raise exception 'missing-id';
  end if;
  select data into o from public.docs where col = p_col and id = the_id for update;

  if op = 'del' then
    if o is null then return the_id; end if;
    kind := 'delete'; n := null;
  elsif op = 'update' then
    if o is null then raise exception 'not-found'; end if;
    kind := 'update'; n := public.yg_apply(o, p_patch);
  elsif op = 'set' then
    kind := case when o is null then 'create' else 'update' end;
    n := public.yg_apply(case when p_merge then o else '{}'::jsonb end, p_patch);
  elsif op = 'add' then
    kind := 'create'; n := public.yg_apply('{}'::jsonb, p_patch);
  else
    raise exception 'bad-op';
  end if;

  -- 이름·시각은 앱이 보낸 값을 믿지 않고 서버가 교인 명부를 보고 적음 (2026-12-17)
  if kind <> 'delete' then
    if kind = 'create' and p_col in ('posts', 'pastorNotes') then
      n := n || jsonb_build_object('author', nm, 'ts', t);
    elsif kind = 'create' and p_col = 'board' then
      n := n || jsonb_build_object('ts', t);
    elsif kind = 'create' and p_col = 'notices' then
      n := n || jsonb_build_object('by', nm, 'ts', t);
    elsif p_col = 'answers' then
      if n->>'uid' = u then n := n || jsonb_build_object('name', nm); end if;
      if (o->'reply') is distinct from (n->'reply') then n := n || jsonb_build_object('replyBy', nm, 'replyTs', t); end if;
    elsif p_col = 'lessons' and jsonb_typeof(n->'url') = 'string' and n->>'url' ~* '^(http://|(www\.|m\.)?youtube\.com/|youtu\.be/)' then
      n := n || jsonb_build_object('url', 'https://' || regexp_replace(n->>'url', '^http://', '', 'i'));
    end if;
    if kind = 'update' and p_col in ('posts', 'pastorNotes') and jsonb_typeof(n->'comments') = 'array' then
      k := jsonb_array_length(n->'comments');
      if k > coalesce(jsonb_array_length(o->'comments'), 0) and n->'comments'->(k - 1)->>'uid' = u then
        n := jsonb_set(n, array['comments', (k - 1)::text], jsonb_build_object('uid', u, 'author', nm, 'text', n->'comments'->(k - 1)->'text', 'ts', t));
      end if;
    end if;
    -- 묶음마다 전체 크기 한도
    cap := case when p_col in ('posts', 'pastorNotes') then 2500000 when p_col = 'board' then 450000 when p_col = 'push' then 4000 else 60000 end;
    if octet_length(n::text) > cap then raise exception 'too-big' using errcode = '42501'; end if;
  end if;

  if public.yg_can(kind, p_col, the_id, o, n) is not true then
    raise exception 'permission-denied' using errcode = '42501';
  end if;
  -- 화면을 망가뜨리는 값 막기 (2026-12-09): 문서 번호에 따옴표·꺾쇠 금지, 사진은 data:image 만
  if kind = 'create' and (the_id ~ '["''<>&\\]' or char_length(the_id) > 120) then
    raise exception 'bad-id' using errcode = '42501';
  end if;
  if kind <> 'delete' and p_col in ('posts', 'pastorNotes', 'board') and coalesce(n->>'img', '') <> '' and (n->>'img') !~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' then
    raise exception 'bad-img' using errcode = '42501';
  end if;

  if kind = 'delete' then
    delete from public.docs where col = p_col and id = the_id;
  else
    insert into public.docs (col, id, data, updated_at) values (p_col, the_id, n, now())
    on conflict (col, id) do update set data = excluded.data, updated_at = now();
  end if;
  return the_id;
end $$;

revoke all on function public.yg_write(text, text, text, jsonb, boolean) from public, anon;
grant execute on function public.yg_write(text, text, text, jsonb, boolean) to authenticated;
revoke truncate, references, trigger on public.docs from anon, authenticated;   -- 쓰지 않는 권한 빼기 (2026-12-17)
grant select on public.docs to anon, authenticated;
