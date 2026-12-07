import 'server-only';

import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '@/lib/prisma';

const PASSWORD_RESET_TOKEN_LIFETIME_MS = 60 * 60 * 1000;

export type CreatedPasswordResetToken = {
  token: string;
  expiresAt: Date;
};

export type GeneratedPasswordResetToken = CreatedPasswordResetToken & {
  tokenHash: string;
  createdAt: Date;
};

export function hashPasswordResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function generatePasswordResetToken(): GeneratedPasswordResetToken {
  const token = randomBytes(32).toString('base64url');

  const tokenHash = hashPasswordResetToken(token);

  const createdAt = new Date();

  const expiresAt = new Date(
    createdAt.getTime() + PASSWORD_RESET_TOKEN_LIFETIME_MS,
  );

  return {
    token,
    tokenHash,
    createdAt,
    expiresAt,
  };
}

export async function createPasswordResetToken(
  userId: string,
): Promise<CreatedPasswordResetToken> {
  const generatedToken = generatePasswordResetToken();

  await prisma.passwordResetToken.upsert({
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
