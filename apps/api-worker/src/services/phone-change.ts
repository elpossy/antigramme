import { eq } from 'drizzle-orm';
import type { Db } from '../db';
import type { Env } from '../env';
import { user } from '../schema';
import { Forbidden, NotFound } from '../errors';
import { deliverOTP } from '../otp';

const CODE_TTL_MS = 5 * 60 * 1000;
const OLD_NUMBER_GRANT_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

interface Challenge {
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

async function generateCode(): Promise<string> {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0]! % 900000));
}

async function hashCode(code: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * ⚠️ État en mémoire par isolate : en serverless, les challenges peuvent se
 * perdre entre requêtes. Même limite que l'original NestJS (in-memory),
 * amplifiée sur Workers — à migrer vers un KV/DO si le flow doit être fiable.
 */
export class PhoneChangeService {
  private oldNumberChallenges = new Map<string, Challenge>();
  private oldNumberConfirmedAt = new Map<string, number>();
  private newNumberChallenges = new Map<string, Challenge & { newNumber: string }>();

  constructor(
    private db: Db,
    private env: Env,
  ) {}

  async requestOldNumberReverification(userId: string) {
    const [row] = await this.db
      .select({ phoneNumber: user.phoneNumber })
      .from(user)
      .where(eq(user.id, userId));
    if (!row?.phoneNumber) throw NotFound('Aucun numéro associé à ce compte');
    const code = await generateCode();
    this.oldNumberChallenges.set(userId, {
      codeHash: await hashCode(code),
      expiresAt: Date.now() + CODE_TTL_MS,
      attempts: 0,
    });
    deliverOTP(this.env, row.phoneNumber, code).catch((err) => {
      console.error(`Échec envoi OTP de reconfirmation pour ${userId} :`, err);
    });
    return { sent: true };
  }

  async confirmOldNumber(userId: string, code: string) {
    const challenge = this.oldNumberChallenges.get(userId);
    if (!challenge || challenge.expiresAt < Date.now()) {
      throw Forbidden('Code expiré ou inexistant, redemande un envoi');
    }
    if (challenge.attempts >= MAX_ATTEMPTS) {
      this.oldNumberChallenges.delete(userId);
      throw Forbidden('Trop de tentatives, redemande un envoi');
    }
    if ((await hashCode(code)) !== challenge.codeHash) {
      challenge.attempts += 1;
      throw Forbidden('Code invalide');
    }
    this.oldNumberChallenges.delete(userId);
    this.oldNumberConfirmedAt.set(userId, Date.now());
    return { confirmed: true };
  }

  private assertOldNumberConfirmed(userId: string) {
    const confirmedAt = this.oldNumberConfirmedAt.get(userId);
    if (!confirmedAt || Date.now() - confirmedAt > OLD_NUMBER_GRANT_TTL_MS) {
      throw Forbidden("Reconfirme d'abord ton numéro actuel");
    }
  }

  async requestNewNumberVerification(userId: string, newPhoneNumber: string) {
    this.assertOldNumberConfirmed(userId);
    const [existing] = await this.db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.phoneNumber, newPhoneNumber));
    if (existing) throw Forbidden('Ce numéro est déjà utilisé par un autre compte');
    const code = await generateCode();
    this.newNumberChallenges.set(userId, {
      newNumber: newPhoneNumber,
      codeHash: await hashCode(code),
      expiresAt: Date.now() + CODE_TTL_MS,
      attempts: 0,
    });
    deliverOTP(this.env, newPhoneNumber, code).catch((err) => {
      console.error(`Échec envoi OTP nouveau numéro pour ${userId} :`, err);
    });
    return { sent: true };
  }

  async confirmNewNumber(userId: string, code: string) {
    this.assertOldNumberConfirmed(userId);
    const challenge = this.newNumberChallenges.get(userId);
    if (!challenge || challenge.expiresAt < Date.now()) {
      throw Forbidden('Code expiré ou inexistant, redemande un envoi');
    }
    if (challenge.attempts >= MAX_ATTEMPTS) {
      this.newNumberChallenges.delete(userId);
      throw Forbidden('Trop de tentatives, redemande un envoi');
    }
    if ((await hashCode(code)) !== challenge.codeHash) {
      challenge.attempts += 1;
      throw Forbidden('Code invalide');
    }
    const [updated] = await this.db
      .update(user)
      .set({ phoneNumber: challenge.newNumber, phoneNumberVerified: true })
      .where(eq(user.id, userId))
      .returning();
    this.newNumberChallenges.delete(userId);
    this.oldNumberConfirmedAt.delete(userId);
    return { phoneNumber: updated!.phoneNumber };
  }
}
