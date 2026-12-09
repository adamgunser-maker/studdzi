import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { AuthSession } from "./types";

export const SESSION_COOKIE_NAME = "studdzi_phase1_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

function getSigningSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET environment variable must be set with at least 16 characters in production."
    );
  }
  // Local test/dev fallback only when SESSION_SECRET is unset outside production
  return "studdzi-phase1-local-dev-ephemeral-secret-not-for-prod";
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function encodeSessionToken(session: AuthSession): string {
  const payloadB64 = Buffer.from(JSON.stringify(session), "utf8").toString(
    "base64url"
  );
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function decodeSessionToken(token: string): AuthSession | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  const expectedSig = signPayload(payloadB64);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as AuthSession;
    if (!parsed.accountId || !parsed.role || typeof parsed.expiresAt !== "number") {
      return null;
    }
    if (Date.now() > parsed.expiresAt) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function createSessionTimestamps(): { issuedAt: number; expiresAt: number } {
  const issuedAt = Date.now();
  return { issuedAt, expiresAt: issuedAt + SESSION_TTL_MS };
}

export async function getServerSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return decodeSessionToken(raw);
}

export async function setServerSessionCookie(session: AuthSession): Promise<void> {
  const cookieStore = await cookies();
  const token = encodeSessionToken(session);
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearServerSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
