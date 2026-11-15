export function getClientIp(request: Request): string {
  // Prefer the real IP header provided by the hosting platform.
  const realIp = request.headers.get('x-real-ip')?.trim();

  if (realIp) {
    return realIp;
  }

  // Fall back to the forwarded IP header.
  const forwardedFor = request.headers.get('x-forwarded-for');

  if (forwardedFor) {
    const clientIp = forwardedFor.split(',')[0]?.trim();

    if (clientIp) {
      return clientIp;
    }
  }

  return 'unknown';
}
