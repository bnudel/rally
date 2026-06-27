import { NextResponse } from "next/server";
import { getEvent, updateEvent, deleteEvent } from "../../../../lib/db.js";

export const dynamic = "force-dynamic";

// Remove every secret column before sending an event to the browser.
function toPublic(event) {
  const { host_token, pass_salt, pass_hash, ...pub } = event;
  return pub;
}

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const event = await getEvent(id);
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    const hostToken = request.headers.get("x-host-token");
    const isHost = !!hostToken && hostToken === event.host_token;
    return NextResponse.json({ event: toPublic(event), isHost });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not load the event." }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const event = await getEvent(id);
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    const hostToken = request.headers.get("x-host-token");
    if (!hostToken || hostToken !== event.host_token) {
      return NextResponse.json({ error: "Only the host can edit this." }, { status: 403 });
    }
    const body = await request.json();
    const title = (body.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "An event needs a name." }, { status: 400 });
    }
    let maxPlusOnes = parseInt(body.maxPlusOnes, 10);
    if (!Number.isFinite(maxPlusOnes) || maxPlusOnes < 0) maxPlusOnes = 0;
    if (maxPlusOnes > 50) maxPlusOnes = 50;

    await updateEvent(id, {
      title: title.slice(0, 120),
      description: (body.description || "").slice(0, 4000),
      startsAt: body.startsAt || null,
      location: (body.location || "").slice(0, 300),
      theme: body.theme || "neon",
      emoji: (body.emoji || "🎉").slice(0, 8),
      maxPlusOnes,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not save changes." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const event = await getEvent(id);
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    const hostToken = request.headers.get("x-host-token");
    if (!hostToken || hostToken !== event.host_token) {
      return NextResponse.json({ error: "Only the host can delete this." }, { status: 403 });
    }
    await deleteEvent(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not delete the event." }, { status: 500 });
  }
}
