create table if not exists public.campaigns (
  pda text primary key,
  title text not null,
  pitch text not null,
  keyword text not null,
  audio_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  campaign_pda text not null references public.campaigns (pda),
  promoter text not null,
  url_hash text not null,
  content_hash text not null,
  signature text not null,
  reward_lamports bigint not null,
  created_at timestamptz not null default now(),
  constraint claims_campaign_url_hash_key unique (campaign_pda, url_hash),
  constraint claims_campaign_content_hash_key unique (campaign_pda, content_hash)
);

create index if not exists claims_campaign_created_idx on public.claims (campaign_pda, created_at desc);

alter table public.campaigns enable row level security;
alter table public.claims enable row level security;
