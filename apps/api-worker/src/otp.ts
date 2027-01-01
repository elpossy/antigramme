import type { Env } from './env';

/**
 * Même logique que packages/auth/src/otp-delivery.ts.
 * ⚠️ Workers = isolates éphémères : le store debug en mémoire ne survit pas
 * d'une requête à l'autre de façon fiable. En dev local (wrangler dev) ça
 * fonctionne dans le même process ; en production, AUTH_MODE=production
 * (Termii) est requis — le debug OTP /auth/debug/otp sert au dev uniquement.
 */
const debugOtpStore = new Map<string, string>();

export function peekDebugOTP(phoneNumber: string): string | undefined {
  return debugOtpStore.get(phoneNumber);
}

export async function deliverOTP(env: Env, phoneNumber: string, code: string): Promise<void> {
  if (env.AUTH_MODE === 'debug') {
    debugOtpStore.set(phoneNumber, code);
    console.log(`[AUTH_MODE=debug] OTP pour ${phoneNumber} : ${code}`);
    return;
  }
  if (!env.TERMII_API_KEY) throw new Error('TERMII_API_KEY manquant');
  const base = env.TERMII_BASE_URL ?? 'https://api.ng.termii.com';
  const res = await fetch(`${base}/api/sms/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: env.TERMII_API_KEY,
      to: phoneNumber,
      from: env.TERMII_SENDER_ID ?? 'MonApp',
      channel: 'dnd',
      sms: `Ton code de vérification : ${code}`,
    }),
  });
  if (!res.ok) throw new Error(`Échec envoi SMS Termii (${res.status})`);
}
