import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { CredentialsSignin } from 'next-auth';
import { loginRateLimiter } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/client-ip';
import { normalizeAccountEmail } from '@/features/auth/lib/account-email';

const loginSchema = z.object({
  email: z.string().trim().email().transform(normalizeAccountEmail),
  password: z.string().min(1),
});

class TooManyLoginAttempts extends CredentialsSignin {
  code = 'too_many_attempts';
}

class EmailNotVerified extends CredentialsSignin {
  code = 'email_not_verified';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },

      async authorize(credentials, request) {
        // Identify the client making the login request.
        const clientIp = getClientIp(request);

        // Check the login rate limit.
        let rateLimit;

        try {
          rateLimit = await loginRateLimiter.limit(clientIp);
        } catch (error) {
          console.error('Login rate limiter failed:', error);

          // Fail closed if Redis is unavailable.
          throw new Error('Login service temporarily unavailable.');
        }

        // Reject requests that exceed the limit.
        if (!rateLimit.success) {
          throw new TooManyLoginAttempts();
        }

        const parsedCredentials = loginSchema.safeParse(credentials);

        if (!parsedCredentials.success) {
          return null;
        }

        const { email, password } = parsedCredentials.data;

        const user = await prisma.user.findUnique({
          where: {
            email,
          },
          select: {
            id: true,
            name: true,
            email: true,
            passwordHash: true,
            isActive: true,
            isDemoAccount: true,
            emailVerifiedAt: true,
            role: true,
            sessionVersion: true,
          },
        });
        if (!user || !user.isActive || !user.passwordHash) {
          return null;
        }

        const passwordMatch = await bcrypt.compare(password, user.passwordHash);

        if (!passwordMatch) {
          return null;
        }

        if (!user.isDemoAccount && !user.emailVerifiedAt) {
          throw new EmailNotVerified();
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],

  session: {
    strategy: 'jwt',
  },

  callbacks: {
    async jwt({ token, user }) {
      // Initial login: store the authenticated user's information.
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.sessionVersion = user.sessionVersion;

        return token;
      }

      // Subsequent session checks: verify the user still exists and is active.
      if (typeof token.id !== 'string') {
        return null;
      }

      const currentUser = await prisma.user.findUnique({
        where: {
          id: token.id,
        },
        select: {
          name: true,
          email: true,
          isActive: true,
          isDemoAccount: true,
          emailVerifiedAt: true,
          role: true,
          sessionVersion: true,
        },
      });

      // Invalidate the JWT if the user no longer exists or is inactive.
      if (
        !currentUser ||
        !currentUser.isActive ||
        (!currentUser.isDemoAccount && !currentUser.emailVerifiedAt) ||
        typeof token.sessionVersion !== 'number' ||
        token.sessionVersion !== currentUser.sessionVersion
      ) {
        return null;
      }

      // Keep the JWT role synchronized with the database.
      token.name = currentUser.name;
      token.email = currentUser.email;
      token.role = currentUser.role;
      token.sessionVersion = currentUser.sessionVersion;

      return token;
    },

    async session({ session, token }) {
      if (typeof token.id === 'string') {
        session.user.id = token.id;
      }

      if (
        token.role === 'ADMIN' ||
        token.role === 'MANAGER' ||
        token.role === 'VIEWER'
      ) {
        session.user.role = token.role;
      }

      return session;
    },
  },
});
