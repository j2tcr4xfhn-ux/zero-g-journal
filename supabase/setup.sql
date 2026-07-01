-- ============================================================
-- Zero-G Journal: 新規Supabaseプロジェクト 一発セットアップ
-- 旧プロジェクト(wqrhhzlvidcfjonfxvie)は削除済み(DNS NXDOMAIN)のため、
-- 新しいSupabaseプロジェクトを作り、SQL Editor にこの全文を貼って Run。
-- 冪等（再実行可）。embedding次元は text-embedding-004 = 768。
-- ============================================================

-- 1) 拡張
create extension if not exists vector;

-- 2) entries（日記本体）
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  cleaned_text text,
  summary text,
  ai_question text,
  advice text,
  sentiment_score double precision,
  embedding vector(768),
  created_at timestamptz not null default now()
);

create index if not exists entries_user_created_idx
  on public.entries (user_id, created_at desc);

-- ベクトル類似検索インデックス（cosine）
create index if not exists entries_embedding_idx
  on public.entries using hnsw (embedding vector_cosine_ops);

-- 3) goals（なりたい自分／長期目標）
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists goals_user_created_idx
  on public.goals (user_id, created_at desc);

-- 4) RLS（自分の行のみ読み書き）
alter table public.entries enable row level security;
alter table public.goals enable row level security;

drop policy if exists "entries_select_own" on public.entries;
create policy "entries_select_own" on public.entries
  for select using (auth.uid() = user_id);
drop policy if exists "entries_insert_own" on public.entries;
create policy "entries_insert_own" on public.entries
  for insert with check (auth.uid() = user_id);
drop policy if exists "entries_update_own" on public.entries;
create policy "entries_update_own" on public.entries
  for update using (auth.uid() = user_id);
drop policy if exists "entries_delete_own" on public.entries;
create policy "entries_delete_own" on public.entries
  for delete using (auth.uid() = user_id);

drop policy if exists "goals_select_own" on public.goals;
create policy "goals_select_own" on public.goals
  for select using (auth.uid() = user_id);
drop policy if exists "goals_insert_own" on public.goals;
create policy "goals_insert_own" on public.goals
  for insert with check (auth.uid() = user_id);
drop policy if exists "goals_update_own" on public.goals;
create policy "goals_update_own" on public.goals
  for update using (auth.uid() = user_id);
drop policy if exists "goals_delete_own" on public.goals;
create policy "goals_delete_own" on public.goals
  for delete using (auth.uid() = user_id);

-- 5) ベクトル検索関数（route.js が rpc('match_entries', ...) で使用）
create or replace function public.match_entries(
  query_embedding vector(768),
  match_threshold double precision,
  match_count int,
  p_user_id uuid
)
returns table (
  id uuid,
  cleaned_text text,
  ai_question text,
  similarity double precision
)
language sql
stable
as $$
  select
    e.id,
    e.cleaned_text,
    e.ai_question,
    1 - (e.embedding <=> query_embedding) as similarity
  from public.entries e
  where e.user_id = p_user_id
    and e.embedding is not null
    and 1 - (e.embedding <=> query_embedding) > match_threshold
  order by e.embedding <=> query_embedding
  limit match_count;
$$;
