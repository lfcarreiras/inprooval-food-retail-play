import crypto from "crypto";

export const ADMIN_COOKIE_NAME = "inprooval_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// In-memory rate limiter for Admin login attempts (per IP)
const RATE_WINDOW_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attemptLog = new Map<string, { count: number; resetAt: number }>();

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.RESEND_API_KEY ||
    "inprooval-supermarket-play-hmac-key"
  );
}

export function getExpectedAdminPin(): string {
  return (process.env.ADMIN_PIN || "1974").trim();
}

export function verifyAdminPin(pin: string): boolean {
  const provided = Buffer.from(String(pin || "").trim(), "utf8");
  const expected = Buffer.from(getExpectedAdminPin(), "utf8");
  if (provided.length === 0 || provided.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(provided, expected);
}

export function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = attemptLog.get(ip);
  if (!entry || now > entry.resetAt) {
    attemptLog.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count += 1;
  return { allowed: true };
}

export function clearLoginRateLimit(ip: string): void {
  attemptLog.delete(ip);
}

export function createAdminSessionToken(): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `admin.${exp}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token?: string | null): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "admin") return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp <= Date.now()) return false;
  const payload = `${parts[0]}.${parts[1]}`;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  const a = Buffer.from(parts[2], "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getCookieValue(req: Request, name: string): string | null {
  const cookieHeader = req.headers.get("cookie") || "";
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function isAdminRequest(req: Request): boolean {
  const token = getCookieValue(req, ADMIN_COOKIE_NAME);
  return verifyAdminSessionToken(token);
}
