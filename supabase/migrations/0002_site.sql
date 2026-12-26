-- What the owner changes on the Website pages: texts, rooms, photos, colours and banners.
-- Only differences from the values in lib/site.ts and lib/text.ts are stored.

create table site_draft (
  id          int primary key default 1 check (id = 1),     -- there is only one draft
  data        jsonb not null,
  rev         int not null default 1,                       -- goes up with every save, so two open tabs can't overwrite each other
  updated_at  timestamptz not null default now()
);

create table site_versions (
  id            serial primary key,                         -- the newest one is what guests see
  data          jsonb not null,
  published_at  timestamptz not null default now()
);

create table banners (
  id          uuid primary key default gen_random_uuid(),
  draft       jsonb not null,
  live        jsonb,                                        -- the copy guests see. Null: not on the site
  live_at     timestamptz,
  updated_at  timestamptz not null default now()
);

create table images (
  id          uuid primary key default gen_random_uuid(),
  type        text not null check (type in ('image/jpeg', 'image/png', 'image/webp')),
  bytes       bytea not null,
  created_at  timestamptz not null default now()
);

alter table site_draft    enable row level security;
alter table site_versions enable row level security;
alter table banners       enable row level security;
alter table images        enable row level security;
