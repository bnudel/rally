"use client";

import { useState } from "react";

const EMOJIS = ["🎉", "🪩", "🎂", "🍸", "🔥", "🌮", "🎈", "🎬", "🏖️", "🎮", "☕", "🥳"];
const THEMES = [
  { id: "neon", swatch: "linear-gradient(135deg,#ff3d81,#5be9b9)" },
  { id: "sunset", swatch: "linear-gradient(135deg,#ff8a3d,#ff3d6e)" },
  { id: "midnight", swatch: "linear-gradient(135deg,#6ea8ff,#b18bff)" },
  { id: "lime", swatch: "linear-gradient(135deg,#9bff5b,#5be9b9)" },
];

// Convert a stored ISO timestamp to the value a datetime-local input expects.
function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function EventForm({
  initial = {},
  submitLabel = "Make the page",
  onSubmit,
  busy,
  showPassword = false,
}) {
  const [title, setTitle] = useState(initial.title || "");
  const [when, setWhen] = useState(toLocalInput(initial.starts_at));
  const [location, setLocation] = useState(initial.location || "");
  const [description, setDescription] = useState(initial.description || "");
  const [emoji, setEmoji] = useState(initial.emoji || "🎉");
  const [theme, setTheme] = useState(initial.theme || "neon");
  const [maxPlus, setMaxPlus] = useState(
    Number.isFinite(initial.max_plus_ones) ? initial.max_plus_ones : 0
  );
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    if (!title.trim()) {
      setError("Give it a name so people know what they're saying yes to.");
      return;
    }
    if (showPassword && password.length < 4) {
      setError("Set a host password of at least 4 characters — you'll use it to manage the event.");
      return;
    }
    setError("");
    const payload = {
      title: title.trim(),
      startsAt: when ? new Date(when).toISOString() : null,
      location: location.trim(),
      description: description.trim(),
      emoji,
      theme,
      maxPlusOnes: maxPlus,
    };
    if (showPassword) payload.password = password;
    onSubmit(payload);
  };

  return (
    <div data-theme={theme}>
      <label className="field">
        <span className="label">What's the occasion</span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Rooftop birthday, taco night, game club…"
          maxLength={120}
        />
      </label>

      <div className="row">
        <label className="field">
          <span className="label">When</span>
          <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
        <label className="field">
          <span className="label">Where</span>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Address or vibe"
            maxLength={300}
          />
        </label>
      </div>

      <label className="field">
        <span className="label">The details</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Bring a bottle. Dogs welcome. Starts whenever you get here."
          maxLength={4000}
        />
      </label>

      <label className="field">
        <span className="label">Extra guests each person can bring</span>
        <input
          type="number"
          min="0"
          max="50"
          value={maxPlus}
          onChange={(e) => {
            const n = parseInt(e.target.value, 10);
            setMaxPlus(Number.isFinite(n) && n >= 0 ? Math.min(n, 50) : 0);
          }}
        />
        <span className="hint">
          {maxPlus === 0
            ? "Guests can only RSVP for themselves."
            : `Each guest can bring up to ${maxPlus} other ${maxPlus === 1 ? "person" : "people"}.`}
        </span>
      </label>

      <label className="field">
        <span className="label">Pick an emoji</span>
        <div className="chiprow">
          {EMOJIS.map((e) => (
            <button
              type="button"
              key={e}
              className="chip"
              aria-pressed={emoji === e}
              onClick={() => setEmoji(e)}
            >
              {e}
            </button>
          ))}
        </div>
      </label>

      <label className="field">
        <span className="label">Theme</span>
        <div className="chiprow">
          {THEMES.map((t) => (
            <button
              type="button"
              key={t.id}
              className="chip theme"
              aria-pressed={theme === t.id}
              onClick={() => setTheme(t.id)}
              style={{ background: t.swatch }}
              aria-label={t.id}
            />
          ))}
        </div>
      </label>

      {showPassword ? (
        <label className="field">
          <span className="label">Host password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="You'll enter this to edit or delete later"
            autoComplete="new-password"
          />
          <span className="hint">
            Enter it on any device to manage this event. It's hashed on the server — keep it
            somewhere safe, there's no reset.
          </span>
        </label>
      ) : null}

      <button className="btn block" onClick={submit} disabled={busy}>
        {busy ? "One sec…" : submitLabel}
      </button>
      {error ? <div className="error">{error}</div> : null}
    </div>
  );
}
