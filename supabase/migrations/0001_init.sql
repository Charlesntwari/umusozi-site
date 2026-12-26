-- Bookings, nights the owner has closed, and deposit payments.
-- Room types and prices live in lib/site.ts.

create type booking_status as enum
  ('request', 'held', 'confirmed', 'paid', 'full', 'released', 'declined', 'cancelled', 'refund_due', 'refunded');
create type payment_status as enum ('pending', 'successful', 'failed');

create sequence booking_number start 1017;

create table bookings (
  id          uuid primary key default gen_random_uuid(),   -- secret key in the guest's booking link
  ref         text not null unique default 'UM-' || nextval('booking_number'),
  room_id     text not null,
  check_in    date not null,
  check_out   date not null,
  guests      int  not null check (guests between 1 and 10),
  name        text not null,
  phone       text not null,
  email       text not null,
  note        text not null default '',
  pickup      boolean not null default false,
  lang        text not null default 'en',
  total       int  not null check (total > 0),
  deposit     int  not null check (deposit > 0),
  paid        int  not null default 0 check (paid >= 0),
  status      booking_status not null,
  hold_until  timestamptz,
  sample      boolean not null default false,
  created_at  timestamptz not null default now(),
  check (check_out > check_in),
  check (status <> 'held' or hold_until is not null)
);
create index bookings_room_dates on bookings (room_id, check_in, check_out);
create index bookings_created on bookings (created_at desc);

create table blocked_nights (
  room_id text not null,
  night   date not null,
  primary key (room_id, night)
);

create table payments (
  id          uuid primary key default gen_random_uuid(),   -- also the reference sent to the payment provider
  booking_id  uuid not null references bookings (id) on delete cascade,
  provider    text not null,
  phone       text not null,
  amount      int  not null check (amount > 0),
  status      payment_status not null default 'pending',
  reason      text,
  created_at  timestamptz not null default now(),
  settled_at  timestamptz
);
create index payments_booking on payments (booking_id);

create table login_attempts (
  at timestamptz not null default now()
);

-- Supabase also offers these tables through a public web API. With row level security on
-- and no policies, that API can read and write nothing. The site connects as the table owner.
alter table bookings       enable row level security;
alter table blocked_nights enable row level security;
alter table payments       enable row level security;
alter table login_attempts enable row level security;
