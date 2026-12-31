-- One bench is one visitor's copy of the demo. The folder everyone starts with lives in the code; only changes are saved here.
create table benches (
  id uuid primary key default gen_random_uuid(),
  decisions jsonb not null default '{}',   -- Amara's answers, by question
  created_at timestamptz not null default now()
);

-- What the visitor put in the folder: a note, a sheet, or an answer to a question.
create table added (
  id int generated always as identity primary key,
  bench_id uuid not null references benches on delete cascade,
  kind text not null check (kind in ('note', 'sheet', 'answer')),
  lines jsonb not null,
  facts jsonb not null,
  people jsonb not null,
  orders jsonb not null default '[]',
  created_at timestamptz not null default now()
);

create table sections (
  bench_id uuid not null references benches on delete cascade,
  key text not null check (key in ('bikes', 'people', 'volunteers', 'money', 'problems', 'change')),
  pairs jsonb,                             -- sentences in both languages. Empty means the recorded ones
  approved text,                           -- fingerprint of the exact words Amara approved
  primary key (bench_id, key)
);

-- The log: every AI step, every check and every decision.
create table steps (
  id int generated always as identity primary key,
  bench_id uuid not null references benches on delete cascade,
  file text,
  job text not null,
  by text not null check (by in ('ai', 'code', 'person')),
  what text not null,
  recorded boolean not null default false,
  model text,
  ms int,
  created_at timestamptz not null default now()
);

create index on added (bench_id);
create index on steps (bench_id);

-- Saved AI answers: the same question is asked only once. The key is a fingerprint (hash) of the question.
create table ai_answers (
  key text primary key,
  answer jsonb not null,
  created_at timestamptz not null default now()
);

-- How many times we asked the AI each day, for all visitors together.
create table ai_days (
  day date primary key,
  calls int not null
);
