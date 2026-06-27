"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import EventForm from "../../../components/EventForm.js";
import { fireConfetti } from "../../../components/confetti.js";

function formatWhen(iso) {
  if (!iso) return "Time TBD";
  const d = new Date(iso);
  if (isNaN(d)) return "Time TBD";
  return d.toLocaleString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Marquee({ text, emoji }) {
  const copies = Array.from({ length: 8 });
  return (
    <div className="marquee" aria-label={text}>
      <div className="track" aria-hidden="true">
        {copies.map((_, i) => (
          <span className="unit-group" key={i} style={{ display: "inline-flex" }}>
            <span className={i % 2 ? "unit solid" : "unit"}>{text}</span>
            <span className="dot">{emoji}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function EventPage() {
  const { id } = useParams();
  const router = useRouter();

  const [event, setEvent] = useState(null);
  const [rsvps, setRsvps] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [extra, setExtra] = useState(0); // extra guests beyond yourself
  const [note, setNote] = useState("");
  const [guestToken, setGuestToken] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState("");

  const [editing, setEditing] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [toast, setToast] = useState("");

  const [showUnlock, setShowUnlock] = useState(false);
  const [unlockPass, setUnlockPass] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState("");

  // Host session key lives in sessionStorage (this tab only).
  const hostToken = () => {
    try {
      return sessionStorage.getItem(`rally:host:${id}`);
    } catch {
      return null;
    }
  };

  const loadRsvps = useCallback(async () => {
    const res = await fetch(`/api/events/${id}/rsvp`);
    if (res.ok) {
      const data = await res.json();
      setRsvps(data.rsvps || []);
    }
  }, [id]);

  const loadEvent = useCallback(async () => {
    const ht = hostToken();
    const res = await fetch(`/api/events/${id}`, {
      headers: ht ? { "x-host-token": ht } : {},
    });
    if (res.status === 404) {
      setNotFound(true);
      return null;
    }
    const data = await res.json();
    setEvent(data.event);
    setIsHost(!!data.isHost);
    return data.event;
  }, [id]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const ev = await loadEvent();
        if (!active || !ev) {
          if (active) setLoading(false);
          return;
        }
        await loadRsvps();
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    })();

    // Restore this guest's previous answer, if any (persisted per guest).
    try {
      const saved = JSON.parse(localStorage.getItem(`rally:guest:${id}`) || "null");
      if (saved) {
        setGuestToken(saved.token || null);
        setName(saved.name || "");
        setStatus(saved.status || "");
        setExtra(saved.partySize ? Math.max(0, saved.partySize - 1) : 0);
        setNote(saved.note || "");
      }
    } catch {}

    return () => {
      active = false;
    };
  }, [id, loadEvent, loadRsvps]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  const maxPlus = event?.max_plus_ones || 0;
  const cappedExtra = Math.min(extra, maxPlus);

  const submitRsvp = async () => {
    if (!name.trim()) {
      setRsvpError("Add your name first.");
      return;
    }
    if (!status) {
      setRsvpError("Tap yes, maybe, or no.");
      return;
    }
    setRsvpError("");
    setSubmitting(true);
    const partySize = status === "yes" ? 1 + cappedExtra : 1;
    try {
      const res = await fetch(`/api/events/${id}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, status, partySize, note, guestToken }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save your RSVP.");
      setGuestToken(data.guestToken);
      try {
        localStorage.setItem(
          `rally:guest:${id}`,
          JSON.stringify({ token: data.guestToken, name, status, partySize, note })
        );
      } catch {}
      await loadRsvps();
      if (status === "yes") fireConfetti();
      showToast(guestToken ? "Updated your RSVP" : "You're on the list");
    } catch (e) {
      setRsvpError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Link copied");
    } catch {
      showToast("Copy failed — long-press the URL");
    }
  };

  const unlock = async () => {
    if (!unlockPass) return;
    setUnlocking(true);
    setUnlockError("");
    try {
      const res = await fetch(`/api/events/${id}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: unlockPass }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Wrong password.");
      try {
        sessionStorage.setItem(`rally:host:${id}`, data.hostToken);
      } catch {}
      setUnlockPass("");
      setShowUnlock(false);
      setIsHost(true);
      showToast("Unlocked — you're the host");
    } catch (e) {
      setUnlockError(e.message);
    } finally {
      setUnlocking(false);
    }
  };

  const saveEdit = async (payload) => {
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/events/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-host-token": hostToken() || "" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save.");
      setEvent((prev) => ({
        ...prev,
        ...payload,
        starts_at: payload.startsAt,
        max_plus_ones: payload.maxPlusOnes,
      }));
      setEditing(false);
      showToast("Details updated");
    } catch (e) {
      showToast(e.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const removeEvent = async () => {
    if (!confirm("Delete this event for everyone? This can't be undone.")) return;
    const res = await fetch(`/api/events/${id}`, {
      method: "DELETE",
      headers: { "x-host-token": hostToken() || "" },
    });
    if (res.ok) {
      try {
        sessionStorage.removeItem(`rally:host:${id}`);
      } catch {}
      router.push("/");
    } else {
      showToast("Could not delete.");
    }
  };

  if (loading) {
    return (
      <main className="wrap">
        <p className="muted">Loading…</p>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="wrap center">
        <div className="spacer-lg" />
        <h1 className="hero-title">Nothing here</h1>
        <p className="lede" style={{ margin: "0 auto" }}>
          This invite may have been deleted, or the link is off by a character.
        </p>
        <div className="spacer" />
        <a className="btn" href="/">
          Start your own
        </a>
      </main>
    );
  }

  const yes = rsvps.filter((r) => r.status === "yes");
  const maybe = rsvps.filter((r) => r.status === "maybe");
  const no = rsvps.filter((r) => r.status === "no");
  const headCount = yes.reduce((n, r) => n + (r.party_size || 1), 0);
  const order = { yes: 0, maybe: 1, no: 2 };
  const sorted = [...rsvps].sort((a, b) => order[a.status] - order[b.status]);

  return (
    <main className="wrap" data-theme={event.theme || "neon"}>
      {editing ? (
        <div className="card">
          <div className="kicker">Editing</div>
          <div className="spacer" />
          <EventForm
            initial={event}
            submitLabel="Save changes"
            onSubmit={saveEdit}
            busy={savingEdit}
          />
          <div className="spacer" />
          <button className="btn ghost block" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <>
          <div className="eventemoji">{event.emoji}</div>
          <Marquee text={event.title} emoji={event.emoji} />

          <div className="meta">
            <div className="line">
              <span className="tag">When</span>
              <span className="val">{formatWhen(event.starts_at)}</span>
            </div>
            {event.location ? (
              <div className="line">
                <span className="tag">Where</span>
                <span className="val">{event.location}</span>
              </div>
            ) : null}
            <div className="line">
              <span className="tag">Plus-ones</span>
              <span className="val">
                {maxPlus === 0
                  ? "Just you, no extra guests"
                  : `Up to ${maxPlus} extra per guest`}
              </span>
            </div>
          </div>

          {event.description ? (
            <p style={{ whiteSpace: "pre-wrap", fontSize: 17 }}>{event.description}</p>
          ) : null}

          <div className="spacer" />

          <div className="card">
            <div className="kicker">Your RSVP</div>
            <div className="spacer" />
            <label className="field">
              <span className="label">Your name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Who's this?"
                maxLength={80}
              />
            </label>

            <div className="stickers">
              <button
                type="button"
                className="sticker"
                aria-pressed={status === "yes"}
                onClick={() => setStatus("yes")}
              >
                <span className="big">🙌</span>
                I'm in
              </button>
              <button
                type="button"
                className="sticker"
                aria-pressed={status === "maybe"}
                onClick={() => setStatus("maybe")}
              >
                <span className="big">🤔</span>
                Maybe
              </button>
              <button
                type="button"
                className="sticker"
                aria-pressed={status === "no"}
                onClick={() => setStatus("no")}
              >
                <span className="big">😞</span>
                Can't make it
              </button>
            </div>

            {status === "yes" && maxPlus > 0 ? (
              <label className="field">
                <span className="label">Bringing anyone? (up to {maxPlus} extra)</span>
                <input
                  type="number"
                  min="0"
                  max={maxPlus}
                  value={cappedExtra}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    setExtra(Number.isFinite(n) && n >= 0 ? Math.min(n, maxPlus) : 0);
                  }}
                />
                <span className="hint">
                  {cappedExtra > 0
                    ? `That's ${1 + cappedExtra} of you total.`
                    : "Just you for now."}
                </span>
              </label>
            ) : null}

            <label className="field">
              <span className="label">Leave a note (optional)</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Running late, bringing dessert…"
                maxLength={500}
              />
            </label>

            <button className="btn block" onClick={submitRsvp} disabled={submitting}>
              {submitting ? "Saving…" : guestToken ? "Update RSVP" : "Send it"}
            </button>
            {rsvpError ? <div className="error">{rsvpError}</div> : null}
          </div>

          <div className="counts">
            <span>
              <b>{headCount}</b> going
            </span>
            <span>
              <b>{maybe.length}</b> maybe
            </span>
            <span>
              <b>{no.length}</b> out
            </span>
          </div>

          {sorted.length === 0 ? (
            <p className="muted">No replies yet. Be the first, or send the link around.</p>
          ) : (
            <ul className="guests">
              {sorted.map((r) => (
                <li className="guest" key={r.id}>
                  <span className="who">{r.name}</span>
                  {r.status === "yes" && r.party_size > 1 ? (
                    <span className="plus">+{r.party_size - 1}</span>
                  ) : null}
                  <span className={`pill ${r.status}`}>
                    {r.status === "yes" ? "in" : r.status === "maybe" ? "maybe" : "out"}
                  </span>
                  {r.note ? <span className="note">“{r.note}”</span> : null}
                </li>
              ))}
            </ul>
          )}

          <div className="tools">
            <button className="btn ghost small" onClick={copyLink}>
              Copy invite link
            </button>
            {isHost ? (
              <>
                <button className="btn ghost small" onClick={() => setEditing(true)}>
                  Edit details
                </button>
                <button className="btn ghost small" onClick={removeEvent}>
                  Delete event
                </button>
              </>
            ) : (
              <button className="btn ghost small" onClick={() => setShowUnlock((v) => !v)}>
                Host? Log in
              </button>
            )}
          </div>

          {!isHost && showUnlock ? (
            <div className="unlock">
              <input
                type="password"
                value={unlockPass}
                onChange={(e) => setUnlockPass(e.target.value)}
                placeholder="Host password"
                autoComplete="current-password"
                onKeyDown={(e) => {
                  if (e.key === "Enter") unlock();
                }}
              />
              <button className="btn small" onClick={unlock} disabled={unlocking}>
                {unlocking ? "…" : "Unlock"}
              </button>
            </div>
          ) : null}
          {unlockError ? <div className="error">{unlockError}</div> : null}

          {isHost ? (
            <p className="footer">
              You're the host of this page. Enter your password on any device to manage it — this
              browser stays unlocked until you close the tab.
            </p>
          ) : (
            <div className="footer">Made with Rally</div>
          )}
        </>
      )}

      {toast ? <div className="toast">{toast}</div> : null}
    </main>
  );
}
