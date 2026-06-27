# Rally

A no-login event invite + RSVP app, in the spirit of apps like Partiful: make a page, share
the link, and people RSVP with one tap. No guest accounts, no app install. Built with Next.js
(App Router) and Postgres, designed to run for free on Vercel + Neon.

This is an original, self-hosted project — not affiliated with or copied from Partiful. Rename
it and restyle it however you like.

## How it works

- **Guests** never sign up. They open the link, type a name, tap _I'm in / Maybe / Can't make it_.
  If you allow plus-ones, they can also say how many extra people they're bringing (capped at the
  limit you set). Their browser remembers their answer so they can come back and change it.
- **The host sets a password** when creating the event. To edit or delete it later — from any
  device — you enter that password. The password is never stored anywhere: the server keeps only a
  salted scrypt hash of it. When you enter it correctly, your browser holds a short-lived session
  key for that tab only (cleared when you close it). There's no account and no password reset, so
  keep the password somewhere safe.

### Guest cap (plus-ones)

When creating or editing an event, the host sets **how many extra guests each person can bring**
(0 means RSVP-for-yourself-only). Guests see the limit and can pick up to that many extras when
they say yes. The cap is enforced on the server, so it can't be bypassed by editing the request.

## Deploy it free on Vercel + Neon

You'll need a free Vercel account and a GitHub account.

1. **Put this folder in a GitHub repo.** Create a new repo and push these files to it.
2. **Import it into Vercel.** On vercel.com, _Add New → Project_, pick the repo, and deploy. The
   first deploy may fail until the database exists — that's expected; finish the next step and
   redeploy.
3. **Add a Neon database.** Vercel retired its own Postgres and now provisions databases through
   the Marketplace. In your project: _Storage → Create / Browse Marketplace → Neon_, and create a
   database on the free plan. Vercel injects the `DATABASE_URL` environment variable automatically.
   - CLI alternative: `vercel install neon` from the project directory does the same thing.
4. **Create the tables.** Open the Neon console (_Storage → your database → Open in Neon → SQL
   Editor_) and paste the contents of [`db/schema.sql`](db/schema.sql). Run it once.
5. **Redeploy** so the running app picks up `DATABASE_URL`. Open your Vercel URL and make an event.

Neon's free tier scales the database to zero when idle and wakes on the next request, which suits
an app that gets used in bursts.

### Already deployed an earlier version?

If you created the v1 tables (host token only, no password or guest-cap columns), run
[`db/migrate-v2.sql`](db/migrate-v2.sql) in the Neon SQL Editor instead of recreating everything.

## Run it locally

```bash
npm install

# Pull the env var Vercel/Neon set for you...
vercel env pull .env.local
# ...or copy .env.example to .env.local and paste your Neon connection string into DATABASE_URL.

npm run dev
# http://localhost:3000
```

## What's in here

```
app/
  page.js                          Landing page + create form (sets the host password)
  e/[id]/page.js                   Public event page (marquee, RSVP, guest list, host tools, unlock)
  api/events/route.js              POST  create event (requires a password)
  api/events/[id]/route.js         GET / PATCH / DELETE (host session key required to change)
  api/events/[id]/unlock/route.js  POST  verify host password, hand back the session key
  api/events/[id]/rsvp/route.js    GET list RSVPs / POST add-or-update (enforces the guest cap)
  globals.css                      Theme + all styling (4 color themes)
components/
  EventForm.js                     Shared create/edit form (guest cap + password fields)
  confetti.js                      Dependency-free confetti burst
lib/
  db.js                            Neon queries
  auth.js                          scrypt password hashing + verification
  id.js                            Link IDs + session keys
db/
  schema.sql                       Run once in Neon
  migrate-v2.sql                   Upgrade path from the first version
```

## Make it yours

- **Rename:** the wordmark in `app/page.js`, the `metadata` in `app/layout.js`, and `name` in
  `package.json`.
- **Themes & colors:** the CSS variables and `[data-theme="…"]` blocks in `app/globals.css`. Add a
  theme by adding a block there and an entry in `THEMES` inside `components/EventForm.js`.
- **Fonts:** the Google fonts in `app/layout.js`.
- **Emoji set:** `EMOJIS` in `components/EventForm.js`.
- **Password strength:** the minimum length lives in `app/api/events/route.js` and is mirrored in
  the form in `components/EventForm.js`.

## Notes & limits

- Times are stored in UTC and shown in each viewer's local timezone.
- Anyone with the link can RSVP — there's no gate. That's intentional for casual invites; don't use
  it for anything that needs real privacy or verified identity.
- The host password protects editing and deleting, not viewing. Anyone with the link sees the event
  and the guest list.
- There's no email/notification layer; the page is the source of truth.
