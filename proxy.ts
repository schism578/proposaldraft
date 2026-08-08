// proxy.ts
//
// Route protection for this Next.js version (proxy.ts replaces the
// middleware.ts convention from earlier versions). Optimistic check only —
// API routes that mutate data re-verify the session themselves.

import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/session";

export default async function proxy(req: NextRequest) {
  const token = req.cookies.get("session")?.value;
  const payload = await verifyToken(token);

  if (!payload || payload.purpose !== "session") {
    return NextResponse.redirect(new URL("/login", req.nextUrl.origin));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
