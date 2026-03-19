interface RateLimiterOptions {
  maxAttempts: number;
  windowMs: number;
}

interface RateLimiterState {
  attempts: number[];
}

const limiters = new Map<string, RateLimiterState>();

export function checkRateLimit(
  key: string,
  { maxAttempts, windowMs }: RateLimiterOptions,
): { allowed: boolean; retryAfterMs: number } {
  const now = Date.now();

  if (!limiters.has(key)) {
    limiters.set(key, { attempts: [] });
  }

  const state = limiters.get(key)!;

  // Remove expired attempts
  state.attempts = state.attempts.filter((t) => now - t < windowMs);

  if (state.attempts.length >= maxAttempts) {
    const oldest = state.attempts[0];
    const retryAfterMs = windowMs - (now - oldest);
    return { allowed: false, retryAfterMs };
  }

  state.attempts.push(now);
  return { allowed: true, retryAfterMs: 0 };
}

export const AUTH_RATE_LIMIT = { maxAttempts: 5, windowMs: 60_000 };
