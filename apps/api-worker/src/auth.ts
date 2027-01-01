import { betterAuth } from 'better-auth';
import { phoneNumber } from 'better-auth/plugins';
import { Pool } from 'pg';
import { randomUUID } from 'crypto';
import type { Env } from './env';
import { corsOrigins, publicBaseUrl } from './env';
import { databaseUrl } from './db';
import { deliverOTP } from './otp';

/**
 * Même configuration que packages/auth/src/index.ts, adaptée Workers :
 * - instance créée par requête (env + URL publique variables)
 * - Pool pg branché sur la connectionString Hyperdrive (Neon)
 * - plugins : phoneNumber (OTP) — signUpOnVerification identique
 * Garde-fou : AUTH_MODE=debug interdit si BETTER_AUTH_URL est un domaine prod
 * (équivalent Workers du garde NODE_ENV=production de otp-delivery.ts).
 */
export function createAuth(env: Env, request: Request) {
  const secret = env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error('BETTER_AUTH_SECRET manquant (wrangler secret put)');
  if (env.AUTH_MODE === 'debug' && env.BETTER_AUTH_URL && !env.BETTER_AUTH_URL.includes('localhost')) {
    throw new Error('AUTH_MODE=debug interdit sur un domaine non-local — passe AUTH_MODE=production.');
  }

  const hasGoogle = env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET;
  const hasApple = env.APPLE_CLIENT_ID && env.APPLE_CLIENT_SECRET;

  return betterAuth({
    database: new Pool({ connectionString: databaseUrl(env) }),
    secret,
    baseURL: publicBaseUrl(request, env),
    trustedOrigins: corsOrigins(env),
    user: {
      additionalFields: {
        // input: false : modifiables uniquement via PATCH /users/me/profile (validé).
        firstName: { type: 'string', required: false, input: false },
        lastName: { type: 'string', required: false, input: false },
        username: { type: 'string', required: false, input: false },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: { ...user, username: `renard_${randomUUID().replaceAll('-', '').slice(0, 12)}` },
          }),
        },
      },
    },
    socialProviders: {
      ...(hasGoogle
        ? { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET! } }
        : {}),
      ...(hasApple
        ? {
            apple: {
              clientId: env.APPLE_CLIENT_ID!,
              clientSecret: env.APPLE_CLIENT_SECRET!,
              appBundleIdentifier: env.APPLE_APP_BUNDLE_ID,
            },
          }
        : {}),
    },
    plugins: [
      phoneNumber({
        sendOTP: ({ phoneNumber: num, code }) => {
          deliverOTP(env, num, code).catch((err) => {
            console.error(`Échec envoi OTP pour ${num} :`, err);
          });
        },
        signUpOnVerification: {
          getTempEmail: () => `undefined+${randomUUID()}@pink.com`,
          getTempName: (num: string) => num,
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
