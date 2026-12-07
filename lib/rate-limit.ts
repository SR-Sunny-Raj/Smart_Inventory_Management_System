import { Redis } from '@upstash/redis';
import { Ratelimit } from '@upstash/ratelimit';

// Initialize the Redis client using environment variables.
const redis = Redis.fromEnv();

// Registration rate limiter.
export const registrationRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '15 m'),
  prefix: 'smart-inventory:register',
});

// Login rate limiter.
export const loginRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '15 m'),
  prefix: 'smart-inventory:login',
});

// Verification-email resend rate limiter.
export const verificationEmailRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(3, '15 m'),
  prefix: 'smart-inventory:verification-email',
});

export const accountSecurityRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '15 m'),
  prefix: 'smart-inventory:account-security',
});

export const passwordResetRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(3, '15 m'),
  prefix: 'smart-inventory:password-reset',
});
