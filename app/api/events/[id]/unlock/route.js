import { NextResponse } from "next/server";
import { getEvent } from "../../../../../lib/db.js";
import { verifyPassword } from "../../../../../lib/auth.js";

export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const event = await getEvent(id);
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    const body = await request.json();
    const ok = verifyPassword(body.password || "", event.pass_salt, event.pass_hash);
    if (!ok) {
      return NextResponse.json({ error: "Wrong password." }, { status: 403 });
    }
    // Hand back the session key the browser uses to edit/delete this event.
    return NextResponse.json({ hostToken: event.host_token });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not unlock." }, { status: 500 });
  }
}
