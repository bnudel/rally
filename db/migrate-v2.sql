-- Run this in the Neon SQL Editor ONLY if you already created the v1 tables
-- (which had host_token but no password or guest-cap columns).
-- It is safe to run more than once.

alter table events add column if not exists pass_salt     text;
alter table events add column if not exists pass_hash     text;
alter table events add column if not exists max_plus_ones int not null default 0;

-- Existing v1 events have no password set. They can still be managed with the
-- host token your browser saved at creation time. New events created after this
-- migration will use the password flow.
