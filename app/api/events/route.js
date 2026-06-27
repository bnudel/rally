import { NextResponse } from "next/server";
import { createEvent } from "../../../lib/db.js";

export async function POST(request) {
  try {
    const body = await request.json();
    const title = (body.title || "").trim();
    if (!title) {
      return NextResponse.json({ error: "An event needs a name." }, { status: 400 });
    }
    const password = body.password || "";
    if (password.length < 4) {
      return NextResponse.json(
        { error: "Set a host password of at least 4 characters." },
        { status: 400 }
      );
    }
    let maxPlusOnes = parseInt(body.maxPlusOnes, 10);
    if (!Number.isFinite(maxPlusOnes) || maxPlusOnes < 0) maxPlusOnes = 0;
    if (maxPlusOnes > 50) maxPlusOnes = 50;

    const result = await createEvent({
      title: title.slice(0, 120),
      description: (body.description || "").slice(0, 4000),
      startsAt: body.startsAt || null,
      location: (body.location || "").slice(0, 300),
      theme: body.theme || "neon",
      emoji: (body.emoji || "🎉").slice(0, 8),
      maxPlusOnes,
      password,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not create the event." }, { status: 500 });
  }
}
