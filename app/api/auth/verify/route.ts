// app/api/auth/verify/route.ts

import { NextRequest, NextResponse } from "next/server";
import { verifyToken, createSession } from "@/lib/session";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  const payload = await verifyToken(token);

  if (!payload || payload.purpose !== "magic-login") {
    return NextResponse.redirect(new URL("/login?error=invalid", req.nextUrl.origin));
  }

  await createSession(payload.email);
  return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
}
