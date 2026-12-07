export const DEMO_EMAIL_DOMAIN = 'demo.test';

export function normalizeAccountEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isDemoAccountEmail(email: string): boolean {
  const normalizedEmail = normalizeAccountEmail(email);
  const emailParts = normalizedEmail.split('@');

  if (emailParts.length !== 2) {
    return false;
  }

  const [localPart, domain] = emailParts;

  return localPart.length > 0 && domain === DEMO_EMAIL_DOMAIN;
}
