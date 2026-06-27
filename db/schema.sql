-- Rally schema. Run this once in the Neon SQL Editor
-- (Vercel dashboard -> Storage -> your Neon database -> Open in Neon -> SQL Editor),
-- or paste it into any Postgres client connected with your DATABASE_URL.
--
-- Already created the v1 tables? Run db/migrate-v2.sql instead to add the new columns.

create table if not exists events (
  id            text primary key,
  host_token    text not null,         -- ephemeral session key, handed out after the password check
  pass_salt     text not null,         -- per-event salt for the host password
  pass_hash     text not null,         -- scrypt hash of the host password (never the password itself)
  title         text not null,
  description   text,
  starts_at     timestamptz,
  location      text,
  theme         text not null default 'neon',
  emoji         text not null default '🎉',
  max_plus_ones int  not null default 0, -- extra people each guest may bring (0 = just themselves)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists rsvps (
  id          text primary key,
  event_id    text not null references events(id) on delete cascade,
  guest_token text not null,
  name        text not null,
  status      text not null check (status in ('yes','maybe','no')),
  party_size  int  not null default 1,
  note        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists rsvps_event_idx on rsvps (event_id);
create unique index if not exists rsvps_guest_unique on rsvps (event_id, guest_token);
