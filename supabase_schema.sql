-- ====================================================================
-- COMMITPULSE DATABASE SCHEMA
-- Paste this script into the Supabase SQL Editor to create the tables.
-- ====================================================================

-- 1. Drop existing tables if they exist (clean setup)
drop table if exists commits cascade;
drop table if exists participants cascade;

-- 2. Create the participants table
create table participants (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  github_username text not null unique,
  repo_url text not null,
  owner text not null,
  repo text not null,
  total_commits integer default 0 not null,
  today_commits integer default 0 not null,
  last_push timestamp with time zone,
  status text default 'inactive' not null,
  last_commit_message text,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Create the commits table
create table commits (
  id uuid default gen_random_uuid() primary key,
  participant_id uuid references participants(id) on delete cascade not null,
  sha text not null unique,
  message text not null,
  author text not null,
  date timestamp with time zone not null,
  branch text default 'main' not null,
  url text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Enable Row Level Security (RLS) - Read-only public access
alter table participants enable row level security;
alter table commits enable row level security;

-- Create policies for public reading
create policy "Allow public read access to participants"
  on participants for select
  to public
  using (true);

create policy "Allow public read access to commits"
  on commits for select
  to public
  using (true);

-- Create policies for service role / anonymous inserting/updating during syncs
create policy "Allow public write access to participants"
  on participants for all
  to public
  using (true)
  with check (true);

create policy "Allow public write access to commits"
  on commits for all
  to public
  using (true)
  with check (true);

-- Indexes for performance
create index idx_commits_participant_id on commits(participant_id);
create index idx_commits_date on commits(date desc);
create index idx_participants_status on participants(status);
