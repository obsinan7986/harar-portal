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

const ROUTE_MAX_REQUESTS = 30;
const ROUTE_WINDOW_MS = 15 * 60 * 1000;
const routeRequests = new Map<string, AttemptRecord>();

/**
 * Simple in-memory per-IP rate limiter for POST /api/route.
 * Resets on server restart and does not share state across instances.
 */
export function checkRouteRateLimit(ip: string): boolean {
  const key = ip.trim() || "unknown";
  const now = Date.now();
  const existing = routeRequests.get(key);

  if (!existing || now > existing.resetAt) {
    routeRequests.set(key, { count: 1, resetAt: now + ROUTE_WINDOW_MS });
    return true;
  }

  if (existing.count >= ROUTE_MAX_REQUESTS) {
    return false;
  }

  existing.count += 1;
  return true;
}
