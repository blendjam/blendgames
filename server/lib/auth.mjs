import crypto from "node:crypto";

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const sha256 = (s) => crypto.createHash("sha256").update(String(s)).digest();
const b64url = (buf) => Buffer.from(buf).toString("base64url");

/**
 * Single-admin auth. The token is an HMAC-signed expiry; the signing key mixes
 * in the password hash, so changing ADMIN_PASSWORD logs every session out.
 */
export function createAuth({ password, secret }) {
  if (!password || password.length < 10) {
    throw new Error("ADMIN_PASSWORD must be set and at least 10 characters long.");
  }
  const pwHash = sha256(password);
  const key = crypto
    .createHmac("sha256", secret ? Buffer.from(secret) : crypto.randomBytes(32))
    .update(pwHash)
    .digest();
  const sign = (payload) => crypto.createHmac("sha256", key).update(payload).digest("base64url");

  const attempts = new Map(); // ip → { count, resetAt }
  const WINDOW_MS = 10 * 60 * 1000;
  const MAX_ATTEMPTS = 8;

  return {
    /** Returns seconds to wait if rate-limited, else 0. */
    limited(ip) {
      const a = attempts.get(ip);
      if (!a || a.resetAt < Date.now()) return 0;
      return a.count >= MAX_ATTEMPTS ? Math.ceil((a.resetAt - Date.now()) / 1000) : 0;
    },
    checkPassword(ip, input) {
      const ok = crypto.timingSafeEqual(sha256(input ?? ""), pwHash);
      if (ok) {
        attempts.delete(ip);
      } else {
        const a = attempts.get(ip);
        if (!a || a.resetAt < Date.now()) attempts.set(ip, { count: 1, resetAt: Date.now() + WINDOW_MS });
        else a.count++;
      }
      return ok;
    },
    issue() {
      const exp = Date.now() + TOKEN_TTL_MS;
      const payload = b64url(JSON.stringify({ exp }));
      return { token: `${payload}.${sign(payload)}`, expiresAt: new Date(exp).toISOString() };
    },
    verify(header) {
      const token = String(header || "").replace(/^Bearer\s+/i, "");
      const [payload, sig] = token.split(".");
      if (!payload || !sig) return false;
      const expected = Buffer.from(sign(payload));
      const given = Buffer.from(sig);
      if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return false;
      try {
        return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now();
      } catch {
        return false;
      }
    },
  };
}
