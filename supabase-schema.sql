-- Run this SQL in your Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)

-- 1. Table for storing doctor registrations & quiz submissions (phone is PRIMARY KEY)
create table if not exists public.quiz_submissions (
  phone text primary key,
  id uuid not null default gen_random_uuid(),
  conference_name text not null default '',
  doctor_name text not null,
  clinic_address text default '',
  hospital_address text default '',
  score integer not null default 0,
  total_questions integer not null default 0,
  answers jsonb not null default '[]'::jsonb,
  raffle_code text not null,
  is_winner boolean not null default false,
  created_at timestamptz not null default now()
);

-- If you already created quiz_submissions earlier, safely migrate PK to phone & add conference_name:
alter table public.quiz_submissions
  add column if not exists conference_name text not null default '';

alter table public.quiz_submissions
  drop constraint if exists quiz_submissions_pkey;

alter table public.quiz_submissions
  add primary key (phone);

-- 2. Table for editable quiz questions & answers
create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  product_name text not null,
  question text not null,
  options jsonb not null,
  correct_index integer not null,
  explanation text default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Table for conference branding & settings (singleton row id = 'default')
create table if not exists public.app_settings (
  id text primary key default 'default',
  conference_name text not null default 'Qena Pediatrics Conference',
  conference_topic text default '',
  conference_logo text default '',
  updated_at timestamptz not null default now()
);

alter table public.app_settings
  add column if not exists conference_topic text default '';

insert into public.app_settings (id, conference_name, conference_topic, conference_logo)
values ('default', 'Qena Pediatrics Conference', '', '')
on conflict (id) do nothing;

-- Enable RLS (server-side API routes use SUPABASE_SERVICE_ROLE_KEY which bypasses RLS)
alter table public.quiz_submissions enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.app_settings enable row level security;
