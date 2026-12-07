import 'server-only';

import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '@/lib/prisma';

const EMAIL_VERIFICATION_TOKEN_LIFETIME_MS = 60 * 60 * 1000;

export type CreatedEmailVerificationToken = {
  token: string;
  expiresAt: Date;
};

export type GeneratedEmailVerificationToken = CreatedEmailVerificationToken & {
  tokenHash: string;
  createdAt: Date;
};

export function hashEmailVerificationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function generateEmailVerificationToken(): GeneratedEmailVerificationToken {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashEmailVerificationToken(token);
  const createdAt = new Date();
  const expiresAt = new Date(
    createdAt.getTime() + EMAIL_VERIFICATION_TOKEN_LIFETIME_MS,
  );

  return {
    token,
    tokenHash,
    createdAt,
    expiresAt,
  };
}

export async function createEmailVerificationToken(
  userId: string,
): Promise<CreatedEmailVerificationToken> {
  const generatedToken = generateEmailVerificationToken();

  await prisma.emailVerificationToken.upsert({
    where: {
      userId,
    },
    create: {
      userId,
      tokenHash: generatedToken.tokenHash,
      expiresAt: generatedToken.expiresAt,
      createdAt: generatedToken.createdAt,
    },
    update: {
      tokenHash: generatedToken.tokenHash,
      expiresAt: generatedToken.expiresAt,
      createdAt: generatedToken.createdAt,
    },
  });

  return {
    token: generatedToken.token,
    expiresAt: generatedToken.expiresAt,
  };
}
