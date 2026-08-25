/**
 * Envoie (ou affiche) l'OTP selon AUTH_MODE.
 * - debug      : l'OTP est stocké en mémoire (récupérable via GET /auth/debug/otp
 *                dans apps/api) et loggé côté server — aucun SMS envoyé, aucun frais.
 * - production : envoi réel via Termii, sur la route DND (transactionnelle),
 *                nécessaire pour la fiabilité de livraison d'un OTP.
 *
 * Sécurité : si AUTH_MODE=debug ET NODE_ENV=production sont réunis, le
 * process refuse de démarrer plutôt que de risquer d'exposer des OTP en
 * clair en prod — c'est le genre de "backdoor de test oubliée" qui a causé
 * de vraies failles ailleurs.
 */
if (process.env.AUTH_MODE === 'debug' && process.env.NODE_ENV === 'production') {
  throw new Error(
    'AUTH_MODE=debug interdit avec NODE_ENV=production — corrige ta config avant de redémarrer.',
  );
}

// Stockage en mémoire, debug uniquement. Volontairement simple : repart de
// zéro à chaque redémarrage du server, et n'existe jamais en production
// (cf. la garde ci-dessus).
const debugOtpStore = new Map<string, string>();

export function peekDebugOTP(phoneNumber: string): string | undefined {
  return debugOtpStore.get(phoneNumber);
}

export async function deliverOTP(phoneNumber: string, code: string): Promise<void> {
  if (process.env.AUTH_MODE === 'debug') {
    debugOtpStore.set(phoneNumber, code);
    console.log(`[AUTH_MODE=debug] OTP pour ${phoneNumber} : ${code}`);
    return;
  }

  if (!process.env.TERMII_API_KEY) {
    throw new Error('TERMII_API_KEY manquant (voir .env.example)');
  }

  const res = await fetch(`${process.env.TERMII_BASE_URL}/api/sms/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: process.env.TERMII_API_KEY,
      to: phoneNumber,
      from: process.env.TERMII_SENDER_ID ?? 'MonApp',
      channel: 'dnd', // route transactionnelle — la route générique est réservée au promo
      sms: `Ton code de vérification : ${code}`,
    }),
  });

  if (!res.ok) {
    throw new Error(`Échec envoi SMS Termii (${res.status})`);
  }
}
