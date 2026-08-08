// lib/session.ts
//
// Signed, stateless sessions for the contractor-facing dashboard.
// Two token purposes share this signer: short-lived magic-login links
// emailed via /api/auth/request-login, and the longer-lived session
// cookie set once a magic link is redeemed.

import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const encodedKey = new TextEncoder().encode(process.env.SESSION_SECRET!);

type TokenPayload = {
  email: string;
  purpose: "session" | "magic-login";
};

export async function signToken(payload: TokenPayload, expiresIn: string) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(encodedKey);
}

export async function verifyToken(token: string | undefined | null) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, encodedKey, { algorithms: ["HS256"] });
    return payload as unknown as TokenPayload;
  } catch {
    return null;
  }
}

export async function createSession(email: string) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const token = await signToken({ email, purpose: "session" }, "7d");
  const cookieStore = await cookies();
  cookieStore.set("session", token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
}

export async function verifySession() {
  const cookieStore = await cookies();
  const payload = await verifyToken(cookieStore.get("session")?.value);
  if (!payload || payload.purpose !== "session") return null;
  return { email: payload.email };
}
