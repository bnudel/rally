"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import EventForm from "../components/EventForm.js";

export default function Home() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const create = async (payload) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      // Keep this tab unlocked with the session key (cleared when the tab closes).
      // The password is the real, portable credential for managing the event elsewhere.
      try {
        sessionStorage.setItem(`rally:host:${data.id}`, data.hostToken);
      } catch {}
      router.push(`/e/${data.id}`);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <main className="wrap">
      <div className="kicker">Round everyone up</div>
      <h1 className="hero-title">
        Make a page.
        <br />
        Share the <span className="pop">link.</span>
      </h1>
      <p className="lede">
        Throw something together in a few seconds. People tap one button to RSVP — no app, no
        account, no chasing replies in a group chat.
      </p>

      <div className="spacer-lg" />

      <div className="card">
        <EventForm submitLabel="Make the page" onSubmit={create} busy={busy} showPassword />
        {error ? <div className="error">{error}</div> : null}
      </div>

      <div className="footer">Built with Rally · self-hosted, link-only, yours to keep</div>
    </main>
  );
}
