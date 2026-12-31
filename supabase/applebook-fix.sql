-- =====================================================================
-- Apple Book — Supabase setup / repair (v47).
-- Supabase → SQL Editor → New query → paste the WHOLE file → Run.
-- Safe to run more than once. It does not delete any data. Existing
-- policies and functions are left as they are; only missing parts are added.
-- =====================================================================
begin;

-- Remember which tables already had policies, so they are not widened.
create temporary table abfix_had on commit drop as
  select distinct schemaname||'.'||tablename as t from pg_policies;

-- ---------- tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text, username_normalized text generated always as (lower(username)) stored, handle text, bio text default '', status text default '',
  role text not null default 'member', created_at timestamptz not null default now(),
  avatar_url text, avatar_emoji text, interest text default '', app_data jsonb not null default '{}'::jsonb
);
alter table public.profiles
  add column if not exists username_normalized text generated always as (lower(username)) stored, add column if not exists handle text,
  add column if not exists avatar_url text, add column if not exists avatar_emoji text,
  add column if not exists interest text default '', add column if not exists app_data jsonb not null default '{}'::jsonb;

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending', created_at timestamptz not null default now(),
  unique (requester_id, recipient_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  content text not null default '', created_at timestamptz not null default now()
);
alter table public.messages
  add column if not exists read_at timestamptz, add column if not exists image_path text,
  add column if not exists edited_at timestamptz, add column if not exists deleted_at timestamptz,
  add column if not exists reply_to_id uuid, add column if not exists forwarded_from_id uuid,
  add column if not exists pinned_at timestamptz;
-- These indexes make opening chats and sending noticeably faster.
create index if not exists abfix_messages_sender on public.messages (sender_id, created_at desc);
create index if not exists abfix_messages_receiver on public.messages (receiver_id, created_at desc);
create index if not exists abfix_friend_recipient on public.friendships (recipient_id);
create index if not exists abfix_friend_requester on public.friendships (requester_id);

create table if not exists public.applebook_user_state (user_id uuid primary key references auth.users(id) on delete cascade, data jsonb not null default '{}'::jsonb, updated_at timestamptz default now());
create table if not exists public.applebook_content (kind text not null, id text not null, owner_id uuid not null references auth.users(id) on delete cascade, data jsonb not null default '{}'::jsonb, updated_at timestamptz default now(), primary key (kind, id));
create table if not exists public.applebook_site_settings (id int primary key, data jsonb not null default '{}'::jsonb);
create table if not exists public.applebook_interactions (id text primary key, kind text not null, object_id text not null, actor_id uuid not null references auth.users(id) on delete cascade, data jsonb not null default '{}'::jsonb);
create index if not exists abfix_interactions_actor on public.applebook_interactions (actor_id);
create table if not exists public.applebook_message_reactions (message_id uuid not null references public.messages(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, reaction text not null default '❤️', primary key (message_id, user_id));

-- New in v47: notices (poke, friend requests, comments) and reports that moderators can see.
create table if not exists public.applebook_notices (
  id bigint generated always as identity primary key,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  txt text not null check (char_length(txt) <= 700), go text default '', type text default '',
  created_at timestamptz not null default now()
);
create index if not exists abfix_notices_recipient on public.applebook_notices (recipient_id);
create table if not exists public.applebook_reports (
  id bigint generated always as identity primary key,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('post','user')), target text not null,
  done boolean not null default false, created_at timestamptz not null default now()
);

create table if not exists public.applebook_communities (id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('group','channel')), title text not null, description text default '', visibility text not null default 'public', owner_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table if not exists public.applebook_community_members (community_id uuid not null references public.applebook_communities(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade, member_role text not null default 'member', primary key (community_id, user_id));
create table if not exists public.applebook_community_messages (id uuid primary key default gen_random_uuid(), community_id uuid not null references public.applebook_communities(id) on delete cascade, sender_id uuid not null references auth.users(id) on delete cascade, body text default '', attachment_path text, attachment_name text, attachment_type text, attachment_size bigint, created_at timestamptz not null default now());
create table if not exists public.applebook_features (id uuid primary key default gen_random_uuid(), feature_key text not null, title text, body text not null, tags text[] default '{}', visibility text not null default 'private', scheduled_at timestamptz, created_by uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now());
create table if not exists public.applebook_user_preferences (user_id uuid primary key references auth.users(id) on delete cascade, accent text, language text, theme text, text_scale int default 100, compact boolean default false, reduced_motion boolean default false, updated_at timestamptz default now());

create table if not exists public.ab_chronicle_bulletins (id uuid primary key default gen_random_uuid(), author_id uuid not null references auth.users(id) on delete cascade, title text not null, body text not null, visibility text not null default 'public', created_at timestamptz not null default now(), updated_at timestamptz default now());
create table if not exists public.ab_chronicle_profile_settings (profile_id uuid primary key references auth.users(id) on delete cascade, player_enabled boolean default false, player_track_title text default '', player_artist text default '', player_audio_url text default '', player_cover_url text default '', custom_css text default '', layout jsonb default '{}'::jsonb, updated_at timestamptz default now());
create table if not exists public.ab_chronicle_top_friends (owner_id uuid not null references auth.users(id) on delete cascade, friend_id uuid not null references auth.users(id) on delete cascade, position int not null, primary key (owner_id, friend_id));
create table if not exists public.ab_chronicle_wall_posts (id uuid primary key default gen_random_uuid(), profile_id uuid not null references auth.users(id) on delete cascade, author_id uuid not null references auth.users(id) on delete cascade, body text not null, moderation_status text not null default 'visible', created_at timestamptz not null default now(), updated_at timestamptz default now());

create table if not exists public.ab_e2ee_key_bundles (user_id uuid primary key references auth.users(id) on delete cascade, public_jwk jsonb not null, key_version int not null default 1, updated_at timestamptz default now());
create table if not exists public.ab_e2ee_messages (id uuid primary key default gen_random_uuid(), sender_id uuid not null references auth.users(id) on delete cascade, receiver_id uuid not null references auth.users(id) on delete cascade, envelope jsonb not null, created_at timestamptz not null default now(), read_at timestamptz);
create table if not exists public.ab_push_subscriptions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, endpoint text not null unique, subscription jsonb not null, updated_at timestamptz default now());

-- ---------- helper functions (names start with abfix_, they replace nothing of yours) ----------
create or replace function public.abfix_rank(uid uuid) returns int language sql stable security definer set search_path = public as
$$ select coalesce((select case role when 'owner' then 5 when 'ceo' then 4 when 'deputy_ceo' then 3 when 'admin' then 2 when 'moderator' then 1 else 0 end from profiles where id = uid), 0) $$;
create or replace function public.abfix_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from friendships f where f.status = 'accepted' and ((f.requester_id = a and f.recipient_id = b) or (f.requester_id = b and f.recipient_id = a))) $$;
create or replace function public.abfix_member(cid uuid, uid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from applebook_community_members where community_id = cid and user_id = uid) $$;
create or replace function public.abfix_open(cid uuid, uid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from applebook_communities c where c.id = cid and (c.visibility = 'public' or c.owner_id = uid)) $$;

-- A user cannot give himself a rank, a badge or lift a ban by editing his own profile.
create or replace function public.abfix_guard_profile() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated','anon') then
    new.role := old.role;
    new.app_data := (coalesce(new.app_data,'{}'::jsonb) - 'accountState' - 'verified')
      || jsonb_strip_nulls(jsonb_build_object('accountState', old.app_data->'accountState', 'verified', old.app_data->'verified'));
  end if;
  return new;
end $$;
drop trigger if exists abfix_guard_profile on public.profiles;
create trigger abfix_guard_profile before update on public.profiles for each row execute function public.abfix_guard_profile();

-- ---------- row level security ----------
create or replace function public.abfix_policy(tbl text, cmd text, using_sql text, check_sql text) returns void language plpgsql as $$
declare sch text := split_part(tbl,'.',1); tab text := split_part(tbl,'.',2); pname text := 'abfix_'||tab||'_'||cmd;
begin
  execute format('alter table %I.%I enable row level security', sch, tab);
  if exists (select 1 from abfix_had where t = tbl) then return; end if;
  execute format('drop policy if exists %I on %I.%I', pname, sch, tab);
  execute format('create policy %I on %I.%I for %s to authenticated %s %s', pname, sch, tab, cmd,
    case when using_sql is null then '' else 'using ('||using_sql||')' end,
    case when check_sql is null then '' else 'with check ('||check_sql||')' end);
end $$;

select public.abfix_policy('public.profiles','select','true',null), public.abfix_policy('public.profiles','update','id = auth.uid()','id = auth.uid()'), public.abfix_policy('public.profiles','insert',null,'id = auth.uid() and role = ''member''');
select public.abfix_policy('public.friendships','select','auth.uid() in (requester_id, recipient_id)',null), public.abfix_policy('public.friendships','insert',null,'requester_id = auth.uid() and status = ''pending'''),
       public.abfix_policy('public.friendships','update','recipient_id = auth.uid()','recipient_id = auth.uid()'), public.abfix_policy('public.friendships','delete','auth.uid() in (requester_id, recipient_id)',null);
select public.abfix_policy('public.messages','select','auth.uid() in (sender_id, receiver_id)',null), public.abfix_policy('public.messages','insert',null,'sender_id = auth.uid() and public.abfix_friends(sender_id, receiver_id)'),
       public.abfix_policy('public.messages','update','receiver_id = auth.uid()','receiver_id = auth.uid()');
select public.abfix_policy('public.applebook_user_state','all','user_id = auth.uid()','user_id = auth.uid()');
select public.abfix_policy('public.applebook_content','select','true',null), public.abfix_policy('public.applebook_content','insert',null,'owner_id = auth.uid()'),
       public.abfix_policy('public.applebook_content','update','owner_id = auth.uid()','owner_id = auth.uid()'), public.abfix_policy('public.applebook_content','delete','owner_id = auth.uid()',null);
select public.abfix_policy('public.applebook_site_settings','select','true',null), public.abfix_policy('public.applebook_site_settings','insert',null,'public.abfix_rank(auth.uid()) = 5'),
       public.abfix_policy('public.applebook_site_settings','update','public.abfix_rank(auth.uid()) = 5','public.abfix_rank(auth.uid()) = 5');
select public.abfix_policy('public.applebook_interactions','select','true',null), public.abfix_policy('public.applebook_interactions','insert',null,'actor_id = auth.uid()'), public.abfix_policy('public.applebook_interactions','delete','actor_id = auth.uid()',null);
select public.abfix_policy('public.applebook_message_reactions','select','exists (select 1 from public.messages m where m.id = message_id and auth.uid() in (m.sender_id, m.receiver_id))',null),
       public.abfix_policy('public.applebook_message_reactions','insert',null,'user_id = auth.uid() and exists (select 1 from public.messages m where m.id = message_id and auth.uid() in (m.sender_id, m.receiver_id))'),
       public.abfix_policy('public.applebook_message_reactions','delete','user_id = auth.uid()',null);
select public.abfix_policy('public.applebook_notices','select','recipient_id = auth.uid()',null), public.abfix_policy('public.applebook_notices','insert',null,'sender_id = auth.uid()'), public.abfix_policy('public.applebook_notices','delete','recipient_id = auth.uid()',null);
select public.abfix_policy('public.applebook_reports','select','reporter_id = auth.uid() or public.abfix_rank(auth.uid()) >= 1',null), public.abfix_policy('public.applebook_reports','insert',null,'reporter_id = auth.uid()'),
       public.abfix_policy('public.applebook_reports','update','public.abfix_rank(auth.uid()) >= 1','public.abfix_rank(auth.uid()) >= 1');
select public.abfix_policy('public.applebook_communities','select','visibility = ''public'' or owner_id = auth.uid() or public.abfix_member(id, auth.uid())',null),
       public.abfix_policy('public.applebook_communities','insert',null,'owner_id = auth.uid()'), public.abfix_policy('public.applebook_communities','delete','owner_id = auth.uid()',null);
select public.abfix_policy('public.applebook_community_members','select','user_id = auth.uid() or public.abfix_member(community_id, auth.uid())',null),
       public.abfix_policy('public.applebook_community_members','insert',null,'user_id = auth.uid() and public.abfix_open(community_id, auth.uid()) and (member_role in (''member'',''subscriber'') or exists (select 1 from public.applebook_communities c where c.id = community_id and c.owner_id = auth.uid()))'),
       public.abfix_policy('public.applebook_community_members','delete','user_id = auth.uid()',null);
select public.abfix_policy('public.applebook_community_messages','select','public.abfix_member(community_id, auth.uid())',null),
       public.abfix_policy('public.applebook_community_messages','insert',null,'sender_id = auth.uid() and public.abfix_member(community_id, auth.uid()) and exists (select 1 from public.applebook_communities c where c.id = community_id and (c.kind = ''group'' or c.owner_id = auth.uid()))');
select public.abfix_policy('public.applebook_features','select','created_by = auth.uid() or visibility = ''public''',null), public.abfix_policy('public.applebook_features','insert',null,'created_by = auth.uid()'), public.abfix_policy('public.applebook_features','delete','created_by = auth.uid()',null);
select public.abfix_policy('public.applebook_user_preferences','all','user_id = auth.uid()','user_id = auth.uid()');
select public.abfix_policy('public.ab_chronicle_bulletins','select','author_id = auth.uid() or visibility = ''public'' or (visibility = ''friends'' and public.abfix_friends(author_id, auth.uid()))',null),
       public.abfix_policy('public.ab_chronicle_bulletins','insert',null,'author_id = auth.uid()'), public.abfix_policy('public.ab_chronicle_bulletins','delete','author_id = auth.uid()',null);
select public.abfix_policy('public.ab_chronicle_profile_settings','select','true',null), public.abfix_policy('public.ab_chronicle_profile_settings','insert',null,'profile_id = auth.uid()'), public.abfix_policy('public.ab_chronicle_profile_settings','update','profile_id = auth.uid()','profile_id = auth.uid()');
select public.abfix_policy('public.ab_chronicle_top_friends','select','true',null), public.abfix_policy('public.ab_chronicle_top_friends','insert',null,'owner_id = auth.uid()'), public.abfix_policy('public.ab_chronicle_top_friends','update','owner_id = auth.uid()','owner_id = auth.uid()'), public.abfix_policy('public.ab_chronicle_top_friends','delete','owner_id = auth.uid()',null);
select public.abfix_policy('public.ab_chronicle_wall_posts','select','true',null), public.abfix_policy('public.ab_chronicle_wall_posts','insert',null,'author_id = auth.uid() and (profile_id = auth.uid() or public.abfix_friends(author_id, profile_id))'), public.abfix_policy('public.ab_chronicle_wall_posts','delete','auth.uid() in (author_id, profile_id)',null);
select public.abfix_policy('public.ab_e2ee_key_bundles','select','true',null), public.abfix_policy('public.ab_e2ee_key_bundles','insert',null,'user_id = auth.uid()'), public.abfix_policy('public.ab_e2ee_key_bundles','update','user_id = auth.uid()','user_id = auth.uid()');
select public.abfix_policy('public.ab_e2ee_messages','select','auth.uid() in (sender_id, receiver_id)',null), public.abfix_policy('public.ab_e2ee_messages','insert',null,'sender_id = auth.uid() and public.abfix_friends(sender_id, receiver_id)'), public.abfix_policy('public.ab_e2ee_messages','update','receiver_id = auth.uid()','receiver_id = auth.uid()');
select public.abfix_policy('public.ab_push_subscriptions','all','user_id = auth.uid()','user_id = auth.uid()');

-- ---------- feature feed (author stays hidden in anonymous rooms) ----------
do $$ begin
  if to_regclass('public.applebook_feature_feed') is null then
    create view public.applebook_feature_feed as
      select f.id, f.feature_key, f.title, f.body, f.tags, f.visibility, f.scheduled_at, f.created_at,
             case when f.feature_key in ('soul','gifts') then null else coalesce(p.app_data->>'displayName', p.username) end as author_name
      from public.applebook_features f left join public.profiles p on p.id = f.created_by
      where f.visibility = 'public';
    grant select on public.applebook_feature_feed to authenticated;
  end if;
end $$;

-- ---------- server functions: each one is created only if you do not have it yet ----------
create or replace function public.abfix_missing(fname text) returns boolean language sql stable as
$$ select not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = fname) $$;

do $do$ begin
if public.abfix_missing('applebook_visible_blog_extras') then
  create function public.applebook_visible_blog_extras() returns table(profile_id uuid, blogs jsonb, blog_likes jsonb, blog_comments jsonb)
  language sql stable security definer set search_path = public as $f$
    select s.user_id, coalesce(s.data->'privateProfile'->'blogs','[]'), coalesce(s.data->'privateProfile'->'blogLikes','[]'), coalesce(s.data->'privateProfile'->'blogComments','[]')
    from applebook_user_state s join profiles p on p.id = s.user_id
    where auth.uid() is not null and (p.id = auth.uid() or coalesce(p.app_data->>'vis','all') = 'all' or abfix_friends(p.id, auth.uid())) $f$;
end if;
if public.abfix_missing('applebook_edit_message') then
  create function public.applebook_edit_message(target_message_id uuid, new_content text) returns void language plpgsql security definer set search_path = public as $f$
  begin
    update messages set content = left(new_content, 4000), edited_at = now() where id = target_message_id and sender_id = auth.uid() and deleted_at is null;
    if not found then raise exception 'You can edit only your own message.'; end if;
  end $f$;
end if;
if public.abfix_missing('applebook_delete_message') then
  create function public.applebook_delete_message(target_message_id uuid) returns void language plpgsql security definer set search_path = public as $f$
  begin
    update messages set content = '', image_path = null, deleted_at = now() where id = target_message_id and sender_id = auth.uid();
    if not found then raise exception 'You can delete only your own message.'; end if;
  end $f$;
end if;
if public.abfix_missing('applebook_set_profile_role') then
  create function public.applebook_set_profile_role(target_user_id uuid, requested_role text) returns void language plpgsql security definer set search_path = public as $f$
  declare mine int := abfix_rank(auth.uid());
          wanted int := case requested_role when 'member' then 0 when 'moderator' then 1 when 'admin' then 2 when 'deputy_ceo' then 3 when 'ceo' then 4 end;
  begin
    if wanted is null or mine < 3 or wanted >= mine or abfix_rank(target_user_id) >= mine then raise exception 'Not allowed.'; end if;
    update profiles set role = requested_role where id = target_user_id;
  end $f$;
end if;
if public.abfix_missing('applebook_staff_set_account_state') then
  create function public.applebook_staff_set_account_state(target_user_id uuid, requested_state text) returns void language plpgsql security definer set search_path = public as $f$
  begin
    if requested_state not in ('ok','banned','suspended') or abfix_rank(auth.uid()) < 2 or abfix_rank(target_user_id) >= abfix_rank(auth.uid()) then raise exception 'Not allowed.'; end if;
    update profiles set app_data = coalesce(app_data,'{}') || jsonb_build_object('accountState', requested_state) where id = target_user_id;
  end $f$;
end if;
if public.abfix_missing('applebook_staff_set_verified') then
  create function public.applebook_staff_set_verified(target_user_id uuid, requested_value boolean) returns void language plpgsql security definer set search_path = public as $f$
  begin
    if abfix_rank(auth.uid()) < 2 then raise exception 'Not allowed.'; end if;
    update profiles set app_data = coalesce(app_data,'{}') || jsonb_build_object('verified', case when requested_value then 1 else 0 end) where id = target_user_id;
  end $f$;
end if;
if public.abfix_missing('applebook_moderate_content') then
  create function public.applebook_moderate_content(target_content_id text, target_kind text, requested_action text) returns void language plpgsql security definer set search_path = public as $f$
  begin
    if abfix_rank(auth.uid()) < 1 or (target_kind = 'group' and abfix_rank(auth.uid()) < 2) then raise exception 'Not allowed.'; end if;
    if requested_action = 'delete' then delete from applebook_content where id = target_content_id and kind = target_kind;
    elsif requested_action = 'approve' then update applebook_content set data = data || '{"st":"ok"}' where id = target_content_id and kind = target_kind;
    else raise exception 'Unknown action.'; end if;
  end $f$;
end if;
if public.abfix_missing('applebook_broadcast') then
  create function public.applebook_broadcast(announcement_body text) returns void language plpgsql security definer set search_path = public as $f$
  begin
    if abfix_rank(auth.uid()) < 3 then raise exception 'Not allowed.'; end if;
    insert into applebook_notices (recipient_id, sender_id, txt, type)
      select id, auth.uid(), 'Announcement: ' || left(announcement_body, 600), 'broadcast' from profiles;
  end $f$;
end if;
create or replace function public.abfix_new_user() returns trigger language plpgsql security definer set search_path = public as $f$
  declare base text := coalesce(nullif(new.raw_user_meta_data->>'username',''), 'user_' || left(replace(new.id::text,'-',''), 8));
  begin
    if exists (select 1 from profiles where lower(username) = lower(base)) then base := left(base, 14) || '_' || left(replace(new.id::text,'-',''), 5); end if;
    insert into profiles (id, username, handle, app_data)
    values (new.id, base, base, jsonb_strip_nulls(jsonb_build_object('displayName', new.raw_user_meta_data->>'display_name', 'school', new.raw_user_meta_data->>'school', 'year', new.raw_user_meta_data->>'year')))
    on conflict (id) do nothing;
    return new;
  end $f$;
-- Add the "create a profile on sign-up" trigger only when auth.users has no trigger at all.
if not exists (select 1 from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal) then
  create trigger abfix_new_user after insert on auth.users for each row execute function public.abfix_new_user();
end if;
end $do$;

-- Accounts that were registered earlier but never got a profile.
insert into public.profiles (id, username, handle)
select u.id, 'user_'||left(replace(u.id::text,'-',''),10), 'user_'||left(replace(u.id::text,'-',''),10)
from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id)
on conflict (id) do nothing;

-- ---------- permissions (only for signed-in users; rows are still protected by the policies) ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles, public.friendships, public.messages, public.applebook_user_state, public.applebook_content, public.applebook_site_settings,
  public.applebook_interactions, public.applebook_message_reactions, public.applebook_notices, public.applebook_reports,
  public.applebook_communities, public.applebook_community_members, public.applebook_community_messages, public.applebook_features,
  public.applebook_user_preferences, public.ab_chronicle_bulletins, public.ab_chronicle_profile_settings, public.ab_chronicle_top_friends,
  public.ab_chronicle_wall_posts, public.ab_e2ee_key_bundles, public.ab_e2ee_messages, public.ab_push_subscriptions to authenticated;
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('abfix_rank','abfix_friends','abfix_member','abfix_open','applebook_visible_blog_extras','applebook_edit_message','applebook_delete_message','applebook_set_profile_role','applebook_staff_set_account_state','applebook_staff_set_verified','applebook_moderate_content','applebook_broadcast')
  loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    execute format('grant execute on function %s to authenticated', f.sig);
  end loop;
end $$;

-- ---------- file storage (voice messages, photos, files) ----------
insert into storage.buckets (id, name, public, file_size_limit) values
  ('message-files','message-files',false,20971520), ('applebook-community-files','applebook-community-files',false,20971520),
  ('ab-e2ee-files','ab-e2ee-files',false,20971520), ('profile-gifs','profile-gifs',true,8388608)
on conflict (id) do nothing;
-- Keep attachment validation consistent for existing and new buckets.
update storage.buckets
set allowed_mime_types = array[
  'image/jpeg','image/png','image/webp','image/gif',
  'video/mp4','video/webm','video/quicktime',
  'audio/webm','audio/ogg','audio/mp4','audio/aac','audio/mpeg','audio/wav',
  'application/pdf','text/plain','application/zip',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation'
]::text[]
where id in ('message-files','applebook-community-files');
update storage.buckets set allowed_mime_types = array['image/gif']::text[] where id = 'profile-gifs';
update storage.buckets set file_size_limit = 20971520
where id in ('message-files','applebook-community-files','ab-e2ee-files');

create or replace function public.abfix_storage(bucket text, op text, rule text) returns void language plpgsql as $f$
declare pname text := 'abfix_'||replace(bucket,'-','_')||'_'||op;
begin
  if exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname not like 'abfix\_%'
             and lower(pg_policies.cmd) in (lower(op), 'all')
             and coalesce(qual,'')||coalesce(with_check,'') like '%'''||bucket||'''%') then return; end if;
  execute format('drop policy if exists %I on storage.objects', pname);
  execute format('create policy %I on storage.objects for %s to authenticated %s (bucket_id = %L and (%s))', pname, op,
    case when op = 'insert' then 'with check' else 'using' end, bucket, rule);
end $f$;
select public.abfix_storage('message-files','insert','(storage.foldername(name))[1] = auth.uid()::text and public.abfix_friends(auth.uid(), ((storage.foldername(name))[2])::uuid)'),
       public.abfix_storage('message-files','select','auth.uid()::text in ((storage.foldername(name))[1], (storage.foldername(name))[2])'),
       public.abfix_storage('message-files','delete','(storage.foldername(name))[1] = auth.uid()::text'),
       public.abfix_storage('ab-e2ee-files','insert','(storage.foldername(name))[1] = auth.uid()::text and public.abfix_friends(auth.uid(), ((storage.foldername(name))[2])::uuid)'),
       public.abfix_storage('ab-e2ee-files','select','auth.uid()::text in ((storage.foldername(name))[1], (storage.foldername(name))[2])'),
       public.abfix_storage('ab-e2ee-files','delete','(storage.foldername(name))[1] = auth.uid()::text'),
       public.abfix_storage('applebook-community-files','insert','(storage.foldername(name))[1] = auth.uid()::text and public.abfix_member(((storage.foldername(name))[2])::uuid, auth.uid())'),
       public.abfix_storage('applebook-community-files','select','public.abfix_member(((storage.foldername(name))[2])::uuid, auth.uid())'),
       public.abfix_storage('profile-gifs','insert','(storage.foldername(name))[1] = auth.uid()::text'),
       public.abfix_storage('profile-gifs','update','(storage.foldername(name))[1] = auth.uid()::text'),
       public.abfix_storage('profile-gifs','delete','(storage.foldername(name))[1] = auth.uid()::text');

-- ---------- live updates (new messages appear without reloading) ----------
do $$ declare t text; begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  foreach t in array array['messages','friendships','applebook_content','applebook_interactions','applebook_message_reactions','applebook_notices','ab_e2ee_messages','applebook_community_messages'] loop
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

drop function public.abfix_policy(text,text,text,text);
drop function public.abfix_storage(text,text,text);
drop function public.abfix_missing(text);

-- Anonymous clients must never read or mutate application tables, sequences, or RPCs.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon;
commit;

-- =====================================================================
-- Make yourself the owner (run SEPARATELY, after you have registered):
-- update public.profiles set role = 'owner'
--   where id = (select id from auth.users where email = 'YOUR_ACCOUNT_EMAIL');
-- =====================================================================
