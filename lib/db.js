import { neon } from "@neondatabase/serverless";
import { shortId, token } from "./id.js";
import { hashPassword } from "./auth.js";

// Lazily create the connection so a missing env var during build doesn't crash import.
let _sql;
function getSql() {
  if (!_sql) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is not set. Add the Neon integration in Vercel.");
    }
    _sql = neon(process.env.DATABASE_URL);
  }
  return _sql;
}

export async function createEvent({
  title,
  description,
  startsAt,
  location,
  theme,
  emoji,
  maxPlusOnes,
  password,
}) {
  const sql = getSql();
  const id = shortId(8);
  const hostToken = token();
  const { salt, hash } = hashPassword(password);
  await sql`
    insert into events
      (id, host_token, pass_salt, pass_hash, title, description, starts_at, location, theme, emoji, max_plus_ones)
    values (
      ${id},
      ${hostToken},
      ${salt},
      ${hash},
      ${title},
      ${description || null},
      ${startsAt || null},
      ${location || null},
      ${theme || "neon"},
      ${emoji || "🎉"},
      ${Number.isFinite(maxPlusOnes) ? maxPlusOnes : 0}
    )
  `;
  return { id, hostToken };
}

export async function getEvent(id) {
  const sql = getSql();
  const rows = await sql`
    select id, host_token, pass_salt, pass_hash, title, description,
           starts_at, location, theme, emoji, max_plus_ones, created_at
    from events
    where id = ${id}
  `;
  return rows[0] || null;
}

export async function updateEvent(id, fields) {
  const sql = getSql();
  await sql`
    update events set
      title         = ${fields.title},
      description   = ${fields.description || null},
      starts_at     = ${fields.startsAt || null},
      location      = ${fields.location || null},
      theme         = ${fields.theme || "neon"},
      emoji         = ${fields.emoji || "🎉"},
      max_plus_ones = ${Number.isFinite(fields.maxPlusOnes) ? fields.maxPlusOnes : 0},
      updated_at    = now()
    where id = ${id}
  `;
}

export async function deleteEvent(id) {
  const sql = getSql();
  await sql`delete from events where id = ${id}`;
}

export async function listRsvps(eventId) {
  const sql = getSql();
  return await sql`
    select id, guest_token, name, status, party_size, note, created_at
    from rsvps
    where event_id = ${eventId}
    order by created_at asc
  `;
}

export async function upsertRsvp(eventId, { guestToken, name, status, partySize, note }) {
  const sql = getSql();
  const gt = guestToken || token();
  const id = shortId(10);
  const rows = await sql`
    insert into rsvps (id, event_id, guest_token, name, status, party_size, note)
    values (${id}, ${eventId}, ${gt}, ${name}, ${status}, ${partySize || 1}, ${note || null})
    on conflict (event_id, guest_token) do update set
      name       = excluded.name,
      status     = excluded.status,
      party_size = excluded.party_size,
      note       = excluded.note,
      updated_at = now()
    returning guest_token
  `;
  return rows[0].guest_token;
}
