import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { CredentialsSignin } from 'next-auth';
import { loginRateLimiter } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/client-ip';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

class TooManyLoginAttempts extends CredentialsSignin {
  code = 'too_many_attempts';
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
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            passwordHash: true,
            isActive: true,
            role: true,
          },
        });
        if (!user || !user.isActive || !user.passwordHash) {
          return null;
        }

        const passwordMatch = await bcrypt.compare(password, user.passwordHash);

        if (!passwordMatch) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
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
          isActive: true,
          role: true,
        },
      });

      // Invalidate the JWT if the user no longer exists or is inactive.
      if (!currentUser || !currentUser.isActive) {
        return null;
      }

      // Keep the JWT role synchronized with the database.
      token.role = currentUser.role;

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
