import { NextResponse } from "next/server";
import { getEvent, listRsvps, upsertRsvp } from "../../../../../lib/db.js";

export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const event = await getEvent(id);
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    const rows = await listRsvps(id);
    // Strip guest tokens before returning to the public.
    const rsvps = rows.map(({ guest_token, ...r }) => r);
    return NextResponse.json({ rsvps });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not load RSVPs." }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const event = await getEvent(id);
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    const body = await request.json();
    const name = (body.name || "").trim();
    const status = body.status;
    if (!name) {
      return NextResponse.json({ error: "Add your name first." }, { status: 400 });
    }
    if (!["yes", "maybe", "no"].includes(status)) {
      return NextResponse.json({ error: "Pick a response." }, { status: 400 });
    }

    // Enforce the host's guest cap on the server so it can't be bypassed.
    const maxParty = 1 + (event.max_plus_ones || 0);
    let partySize = parseInt(body.partySize, 10);
    if (!Number.isFinite(partySize) || partySize < 1) partySize = 1;
    if (status !== "yes") partySize = 1; // only "yes" brings people
    if (partySize > maxParty) partySize = maxParty;

    const guestToken = await upsertRsvp(id, {
      guestToken: body.guestToken || null,
      name: name.slice(0, 80),
      status,
      partySize,
      note: (body.note || "").slice(0, 500),
    });
    return NextResponse.json({ guestToken });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not save your RSVP." }, { status: 500 });
  }
}
