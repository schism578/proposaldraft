// app/api/cron/keepalive/route.ts
//
// Pings Supabase on a schedule (see vercel.json) so a cheap/free-tier
// project never goes a full week without activity and gets auto-paused.
// Vercel signs scheduled invocations with `Authorization: Bearer
// $CRON_SECRET` automatically once that env var is set on the project.

import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { error } = await supabaseAdmin
    .from("appsumo_codes")
    .select("code", { head: true, count: "exact" })
    .limit(1);

  if (error) {
    console.error("Keepalive ping failed:", error);
    return NextResponse.json({ error: "Keepalive query failed." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, pinged_at: new Date().toISOString() });
}
