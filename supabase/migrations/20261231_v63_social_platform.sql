-- AppleBook v63 Social Platform foundation.
-- Apply to a STAGING Supabase project first. All tables are private by default.
begin;

create table if not exists public.ab_stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('text','image','video')),
  text text check (char_length(text) <= 500),
  media_path text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  check ((kind = 'text' and media_path is null) or (kind in ('image','video') and media_path is not null))
);
create index if not exists ab_stories_expiry_idx on public.ab_stories(expires_at desc);
create index if not exists ab_stories_user_idx on public.ab_stories(user_id, created_at desc);

create table if not exists public.ab_story_views (
  story_id uuid not null references public.ab_stories(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key(story_id, viewer_id)
);

create table if not exists public.ab_user_status (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status_text text not null default '' check (char_length(status_text) <= 80),
  visibility text not null default 'friends' check (visibility in ('all','friends','nobody')),
  updated_at timestamptz not null default now()
);

create table if not exists public.ab_pinned_chats (
  user_id uuid not null references auth.users(id) on delete cascade,
  peer_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, peer_id), check(user_id <> peer_id)
);
create table if not exists public.ab_best_friends (
  user_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, friend_id), check(user_id <> friend_id)
);
create table if not exists public.ab_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content_id uuid not null,
  created_at timestamptz not null default now(),
  unique(user_id, content_id)
);

create table if not exists public.ab_polls (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  question text not null check (char_length(question) between 1 and 240),
  created_at timestamptz not null default now(),
  expires_at timestamptz
);
create table if not exists public.ab_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.ab_polls(id) on delete cascade,
  label text not null check (char_length(label) between 1 and 100),
  created_at timestamptz not null default now()
);
create index if not exists ab_poll_options_poll_idx on public.ab_poll_options(poll_id);
create table if not exists public.ab_poll_votes (
  option_id uuid not null references public.ab_poll_options(id) on delete cascade,
  poll_id uuid not null references public.ab_polls(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(poll_id,user_id)
);

create table if not exists public.ab_achievements (
  achievement_key text primary key,
  title text not null,
  description text not null,
  points integer not null default 0 check(points >= 0)
);
create table if not exists public.ab_user_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_key text not null references public.ab_achievements(achievement_key) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key(user_id,achievement_key)
);
insert into public.ab_achievements(achievement_key,title,description,points) values
 ('first_story','Первая история','Опубликовал первую историю AppleBook.',10),
 ('community_voice','Голос сообщества','Создал первый опрос.',10),
 ('good_friend','Хороший друг','Добавил первого лучшего друга.',5),
 ('creator','Автор','Опубликовал первый пост.',10)
on conflict(achievement_key) do nothing;

create table if not exists public.ab_wallet_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance bigint not null default 0 check(balance >= 0),
  updated_at timestamptz not null default now()
);
create table if not exists public.ab_wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  delta bigint not null check(delta <> 0),
  reason text not null check(char_length(reason) <= 120),
  reference_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists ab_wallet_ledger_user_date_idx on public.ab_wallet_ledger(user_id,created_at desc);

create or replace function public.ab_wallet_transfer(recipient_id uuid, points integer, gift_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare sender uuid := auth.uid();
begin
  if sender is null then raise exception 'Authentication required'; end if;
  if recipient_id is null or recipient_id = sender then raise exception 'Invalid recipient'; end if;
  if points is null or points < 1 or points > 1000 then raise exception 'Invalid points amount'; end if;
  insert into public.ab_wallet_accounts(user_id,balance) values(sender,0) on conflict(user_id) do nothing;
  insert into public.ab_wallet_accounts(user_id,balance) values(recipient_id,0) on conflict(user_id) do nothing;
  perform 1 from public.ab_wallet_accounts where user_id in (sender,recipient_id) order by user_id for update;
  update public.ab_wallet_accounts set balance=balance-points,updated_at=now() where user_id=sender and balance>=points;
  if not found then raise exception 'Insufficient wallet balance'; end if;
  update public.ab_wallet_accounts set balance=balance+points,updated_at=now() where user_id=recipient_id;
  insert into public.ab_wallet_ledger(user_id,delta,reason) values(sender,-points,'Gift sent: '||left(coalesce(gift_note,''),70));
  insert into public.ab_wallet_ledger(user_id,delta,reason) values(recipient_id,points,'Gift received');
end; $$;
revoke all on function public.ab_wallet_transfer(uuid,integer,text) from public, anon;
grant execute on function public.ab_wallet_transfer(uuid,integer,text) to authenticated;

create or replace function public.ab_wallet_claim_daily_reward()
returns bigint language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); current_balance bigint; last_claim timestamptz;
begin
  if actor is null then raise exception 'Authentication required'; end if;
  insert into public.ab_wallet_accounts(user_id,balance) values(actor,0) on conflict(user_id) do nothing;
  select balance into current_balance from public.ab_wallet_accounts where user_id=actor for update;
  select max(created_at) into last_claim from public.ab_wallet_ledger where user_id=actor and reason='Daily reward';
  if last_claim is not null and last_claim > now() - interval '24 hours' then raise exception 'Daily reward already claimed'; end if;
  update public.ab_wallet_accounts set balance=balance+5,updated_at=now() where user_id=actor returning balance into current_balance;
  insert into public.ab_wallet_ledger(user_id,delta,reason) values(actor,5,'Daily reward');
  return current_balance;
end; $$;
revoke all on function public.ab_wallet_claim_daily_reward() from public, anon;
grant execute on function public.ab_wallet_claim_daily_reward() to authenticated;

create table if not exists public.ab_call_sessions (
  id uuid primary key default gen_random_uuid(),
  caller_id uuid not null references auth.users(id) on delete cascade,
  callee_id uuid not null references auth.users(id) on delete cascade,
  media_kind text not null check(media_kind in ('audio','video')),
  status text not null default 'ringing' check(status in ('ringing','accepted','rejected','ended','missed')),
  created_at timestamptz not null default now(),
  ended_at timestamptz,
  check(caller_id <> callee_id)
);
create index if not exists ab_call_sessions_callee_idx on public.ab_call_sessions(callee_id,created_at desc);
create table if not exists public.ab_call_signals (
  id bigint generated always as identity primary key,
  call_id uuid not null references public.ab_call_sessions(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  signal jsonb not null check(pg_column_size(signal) <= 16384),
  created_at timestamptz not null default now()
);
create index if not exists ab_call_signals_call_idx on public.ab_call_signals(call_id,id);

create table if not exists public.ab_group_topics (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.chat_groups(id) on delete cascade,
  title text not null check(char_length(title) between 1 and 120),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create table if not exists public.ab_group_announcements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.chat_groups(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  body text not null check(char_length(body) between 1 and 3000),
  created_at timestamptz not null default now()
);

-- Enable RLS and apply owner/participant policies.
do $$ declare t text; begin
  foreach t in array array['ab_stories','ab_story_views','ab_user_status','ab_pinned_chats','ab_best_friends','ab_bookmarks','ab_polls','ab_poll_options','ab_poll_votes','ab_achievements','ab_user_achievements','ab_wallet_accounts','ab_wallet_ledger','ab_call_sessions','ab_call_signals','ab_group_topics','ab_group_announcements'] loop
    execute format('alter table public.%I enable row level security',t);
  end loop;
end $$;

-- Stories: signed-in users can see active stories; owners manage their own.
drop policy if exists ab_stories_read_active on public.ab_stories;
create policy ab_stories_read_active on public.ab_stories for select to authenticated using(expires_at > now() and (user_id=auth.uid() or exists(select 1 from public.friendships f where f.status='accepted' and ((f.requester_id=auth.uid() and f.recipient_id=ab_stories.user_id) or (f.recipient_id=auth.uid() and f.requester_id=ab_stories.user_id)))));
drop policy if exists ab_stories_insert_own on public.ab_stories;
create policy ab_stories_insert_own on public.ab_stories for insert to authenticated with check(user_id=auth.uid());
drop policy if exists ab_stories_delete_own on public.ab_stories;
create policy ab_stories_delete_own on public.ab_stories for delete to authenticated using(user_id=auth.uid());
drop policy if exists ab_story_views_owner_read on public.ab_story_views;
create policy ab_story_views_owner_read on public.ab_story_views for select to authenticated using(viewer_id=auth.uid() or exists(select 1 from public.ab_stories s where s.id=story_id and s.user_id=auth.uid()));
drop policy if exists ab_story_views_insert_self on public.ab_story_views;
create policy ab_story_views_insert_self on public.ab_story_views for insert to authenticated with check(viewer_id=auth.uid());
drop policy if exists ab_user_status_read_visible on public.ab_user_status;
create policy ab_user_status_read_visible on public.ab_user_status for select to authenticated using(visibility='all' or user_id=auth.uid() or (visibility='friends' and exists(select 1 from public.friendships f where f.status='accepted' and ((f.requester_id=auth.uid() and f.recipient_id=ab_user_status.user_id) or (f.recipient_id=auth.uid() and f.requester_id=ab_user_status.user_id)))));

-- Personal settings and lists.
do $$ declare t text; begin
 foreach t in array array['ab_user_status','ab_pinned_chats','ab_best_friends','ab_bookmarks','ab_wallet_accounts','ab_wallet_ledger'] loop
  execute format('drop policy if exists %I on public.%I',t||'_own',t);
  execute format('create policy %I on public.%I for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid())',t||'_own',t);
 end loop;
end $$;

-- Polls: authenticated read; creator writes; votes are self-attributed.
drop policy if exists ab_polls_read on public.ab_polls;
create policy ab_polls_read on public.ab_polls for select to authenticated using(true);
drop policy if exists ab_polls_insert_own on public.ab_polls;
create policy ab_polls_insert_own on public.ab_polls for insert to authenticated with check(creator_id=auth.uid());
drop policy if exists ab_poll_options_read on public.ab_poll_options;
create policy ab_poll_options_read on public.ab_poll_options for select to authenticated using(true);
drop policy if exists ab_poll_options_insert_creator on public.ab_poll_options;
create policy ab_poll_options_insert_creator on public.ab_poll_options for insert to authenticated with check(exists(select 1 from public.ab_polls p where p.id=poll_id and p.creator_id=auth.uid()));
drop policy if exists ab_poll_votes_read on public.ab_poll_votes;
create policy ab_poll_votes_read on public.ab_poll_votes for select to authenticated using(true);
drop policy if exists ab_poll_votes_insert_self on public.ab_poll_votes;
create policy ab_poll_votes_insert_self on public.ab_poll_votes for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.ab_poll_options o join public.ab_polls p on p.id=o.poll_id where o.id=option_id and p.id=poll_id and (p.expires_at is null or p.expires_at>now())));
drop policy if exists ab_poll_votes_update_self on public.ab_poll_votes;
create policy ab_poll_votes_update_self on public.ab_poll_votes for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());

-- Achievement catalog is public to signed-in users; awards are read-only to users.
drop policy if exists ab_achievements_read on public.ab_achievements;
create policy ab_achievements_read on public.ab_achievements for select to authenticated using(true);
drop policy if exists ab_user_achievements_read_own on public.ab_user_achievements;
create policy ab_user_achievements_read_own on public.ab_user_achievements for select to authenticated using(user_id=auth.uid());

-- Wallet balance/ledger are readable by owner only. No client-side direct writes.
drop policy if exists ab_wallet_accounts_read_own on public.ab_wallet_accounts;
create policy ab_wallet_accounts_read_own on public.ab_wallet_accounts for select to authenticated using(user_id=auth.uid());
drop policy if exists ab_wallet_ledger_read_own on public.ab_wallet_ledger;
create policy ab_wallet_ledger_read_own on public.ab_wallet_ledger for select to authenticated using(user_id=auth.uid());
revoke insert,update,delete on public.ab_wallet_accounts,public.ab_wallet_ledger from anon,authenticated;

-- Call signaling is visible only to call participants. A participant can insert signals as themselves.
drop policy if exists ab_call_sessions_participant_read on public.ab_call_sessions;
create policy ab_call_sessions_participant_read on public.ab_call_sessions for select to authenticated using(auth.uid() in (caller_id,callee_id));
drop policy if exists ab_call_sessions_caller_insert on public.ab_call_sessions;
create policy ab_call_sessions_caller_insert on public.ab_call_sessions for insert to authenticated with check(caller_id=auth.uid());
drop policy if exists ab_call_signals_participant_read on public.ab_call_signals;
create policy ab_call_signals_participant_read on public.ab_call_signals for select to authenticated using(exists(select 1 from public.ab_call_sessions c where c.id=call_id and auth.uid() in (c.caller_id,c.callee_id)));
drop policy if exists ab_call_signals_participant_insert on public.ab_call_signals;
create policy ab_call_signals_participant_insert on public.ab_call_signals for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.ab_call_sessions c where c.id=call_id and auth.uid() in (c.caller_id,c.callee_id)));

-- Group topic/announcement access is restricted to actual group members.
drop policy if exists ab_group_topics_member_read on public.ab_group_topics;
create policy ab_group_topics_member_read on public.ab_group_topics for select to authenticated using(exists(select 1 from public.chat_group_members m where m.group_id=ab_group_topics.group_id and m.user_id=auth.uid()));
drop policy if exists ab_group_topics_member_insert on public.ab_group_topics;
create policy ab_group_topics_member_insert on public.ab_group_topics for insert to authenticated with check(created_by=auth.uid() and exists(select 1 from public.chat_group_members m where m.group_id=ab_group_topics.group_id and m.user_id=auth.uid()));
drop policy if exists ab_group_announcements_member_read on public.ab_group_announcements;
create policy ab_group_announcements_member_read on public.ab_group_announcements for select to authenticated using(exists(select 1 from public.chat_group_members m where m.group_id=ab_group_announcements.group_id and m.user_id=auth.uid()));
drop policy if exists ab_group_announcements_member_insert on public.ab_group_announcements;
create policy ab_group_announcements_member_insert on public.ab_group_announcements for insert to authenticated with check(author_id=auth.uid() and exists(select 1 from public.chat_group_members m where m.group_id=ab_group_announcements.group_id and m.user_id=auth.uid()));

-- Explicit API privileges; RLS remains the row-level gate.
grant select,insert,delete on public.ab_stories to authenticated;
grant select,insert on public.ab_story_views to authenticated;
grant select,insert,update,delete on public.ab_user_status,public.ab_pinned_chats,public.ab_best_friends,public.ab_bookmarks to authenticated;
grant select,insert on public.ab_polls,public.ab_poll_options to authenticated;
grant select,insert,update on public.ab_poll_votes to authenticated;
grant select on public.ab_achievements,public.ab_user_achievements,public.ab_wallet_accounts,public.ab_wallet_ledger to authenticated;
grant select,insert on public.ab_call_sessions to authenticated;
grant select,insert on public.ab_call_signals to authenticated;
grant select,insert on public.ab_group_topics,public.ab_group_announcements to authenticated;

-- Realtime publication entries are added only when the Supabase publication exists.
do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    begin alter publication supabase_realtime add table public.ab_call_sessions; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.ab_call_signals; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.ab_stories; exception when duplicate_object then null; end;
  end if;
end $$;

-- Private media bucket for expiring stories.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('story-media','story-media',false,20971520,array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict(id) do update set public=false,file_size_limit=20971520,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists ab_story_media_owner_upload on storage.objects;
create policy ab_story_media_owner_upload on storage.objects for insert to authenticated with check(bucket_id='story-media' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists ab_story_media_participant_read on storage.objects;
create policy ab_story_media_participant_read on storage.objects for select to authenticated using(bucket_id='story-media' and exists(select 1 from public.ab_stories s where s.media_path=name and s.expires_at>now()));
drop policy if exists ab_story_media_owner_delete on storage.objects;
create policy ab_story_media_owner_delete on storage.objects for delete to authenticated using(bucket_id='story-media' and (storage.foldername(name))[1]=auth.uid()::text);

commit;
