const UNIT_SECONDS: Record<string, number> = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86400,
};

export function getAccessTokenTtlSeconds(value = '15m'): number {
  const match = /^(\d+)(s|m|h|d)$/.exec(value);
  const multiplier = match ? UNIT_SECONDS[match[2]] : undefined;
  const seconds = match && multiplier ? Number(match[1]) * multiplier : NaN;

  if (!Number.isSafeInteger(seconds) || seconds < 1) {
    throw new Error('JWT_ACCESS_EXPIRES_IN must be a positive duration using s, m, h, or d.');
  }
  return seconds;
}
