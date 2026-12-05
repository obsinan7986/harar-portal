/**
 * Simple in-memory login rate limiter (max 5 failed attempts per email+IP in 15 minutes).
 * NOTE: An in-memory limiter resets when the server restarts and does not share state
 * across multiple server instances; it is only a first layer of protection.
 */

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

type AttemptRecord = {
  count: number;
  resetAt: number;
};

const attempts = new Map<string, AttemptRecord>();

function makeKey(email: string, ip: string): string {
  return `${email.trim().toLowerCase()}::${ip.trim() || "unknown"}`;
}

export function isLoginRateLimited(email: string, ip: string): boolean {
  const key = makeKey(email, ip);
  const record = attempts.get(key);
  if (!record) {
    return false;
  }

  if (Date.now() > record.resetAt) {
    attempts.delete(key);
    return false;
  }

  return record.count >= MAX_ATTEMPTS;
}

export function recordFailedLogin(email: string, ip: string): void {
  const key = makeKey(email, ip);
  const now = Date.now();
  const existing = attempts.get(key);

  if (!existing || now > existing.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  existing.count += 1;
}

export function clearFailedLogins(email: string, ip: string): void {
  attempts.delete(makeKey(email, ip));
}
