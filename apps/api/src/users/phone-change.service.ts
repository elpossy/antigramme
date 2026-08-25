import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomInt, createHash } from 'crypto';
import { db, user } from '@mon-app/db';
import { eq } from 'drizzle-orm';
import { deliverOTP } from '@mon-app/auth';

const CODE_TTL_MS = 5 * 60 * 1000; // 5 min, cohérent avec packages/auth/src/otp-delivery.ts
const OLD_NUMBER_GRANT_TTL_MS = 10 * 60 * 1000; // fenêtre pour finir le changement une fois l'ancien numéro reconfirmé
const MAX_ATTEMPTS = 5;

interface Challenge {
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

function generateCode() {
  return randomInt(100000, 999999).toString();
}

function hashCode(code: string) {
  return createHash('sha256').update(code).digest('hex');
}

@Injectable()
export class PhoneChangeService {
  // Étape 1 : reconfirmer l'ancien numéro. Clé = userId.
  private oldNumberChallenges = new Map<string, Challenge>();
  // Autorisation temporaire une fois l'ancien numéro reconfirmé. Clé = userId.
  private oldNumberConfirmedAt = new Map<string, number>();
  // Étape 2 : vérifier le nouveau numéro (uniquement accessible après l'étape 1). Clé = userId.
  private newNumberChallenges = new Map<string, Challenge & { newNumber: string }>();

  // Note : stockage en mémoire, pas de nettoyage périodique des entrées
  // abandonnées pour l'instant (v1 pragmatique) — à revoir si ça devient un
  // souci mémoire réel en prod.

  async requestOldNumberReverification(userId: string) {
    const [row] = await db
      .select({ phoneNumber: user.phoneNumber })
      .from(user)
      .where(eq(user.id, userId));
    if (!row?.phoneNumber) throw new NotFoundException('Aucun numéro associé à ce compte');

    const code = generateCode();
    this.oldNumberChallenges.set(userId, {
      codeHash: hashCode(code),
      expiresAt: Date.now() + CODE_TTL_MS,
      attempts: 0,
    });
    deliverOTP(row.phoneNumber, code).catch((err) => {
      console.error(`Échec envoi OTP de reconfirmation pour ${userId} :`, err);
    });
    return { sent: true };
  }

  confirmOldNumber(userId: string, code: string) {
    const challenge = this.oldNumberChallenges.get(userId);
    if (!challenge || challenge.expiresAt < Date.now()) {
      throw new ForbiddenException('Code expiré ou inexistant, redemande un envoi');
    }
    if (challenge.attempts >= MAX_ATTEMPTS) {
      this.oldNumberChallenges.delete(userId);
      throw new ForbiddenException('Trop de tentatives, redemande un envoi');
    }
    if (hashCode(code) !== challenge.codeHash) {
      challenge.attempts += 1;
      throw new ForbiddenException('Code invalide');
    }

    this.oldNumberChallenges.delete(userId);
    this.oldNumberConfirmedAt.set(userId, Date.now());
    return { confirmed: true };
  }

  private assertOldNumberConfirmed(userId: string) {
    const confirmedAt = this.oldNumberConfirmedAt.get(userId);
    if (!confirmedAt || Date.now() - confirmedAt > OLD_NUMBER_GRANT_TTL_MS) {
      throw new ForbiddenException("Reconfirme d'abord ton numéro actuel");
    }
  }

  async requestNewNumberVerification(userId: string, newPhoneNumber: string) {
    this.assertOldNumberConfirmed(userId);

    const [existing] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.phoneNumber, newPhoneNumber));
    if (existing) throw new ForbiddenException('Ce numéro est déjà utilisé par un autre compte');

    const code = generateCode();
    this.newNumberChallenges.set(userId, {
      newNumber: newPhoneNumber,
      codeHash: hashCode(code),
      expiresAt: Date.now() + CODE_TTL_MS,
      attempts: 0,
    });
    deliverOTP(newPhoneNumber, code).catch((err) => {
      console.error(`Échec envoi OTP nouveau numéro pour ${userId} :`, err);
    });
    return { sent: true };
  }

  async confirmNewNumber(userId: string, code: string) {
    this.assertOldNumberConfirmed(userId);

    const challenge = this.newNumberChallenges.get(userId);
    if (!challenge || challenge.expiresAt < Date.now()) {
      throw new ForbiddenException('Code expiré ou inexistant, redemande un envoi');
    }
    if (challenge.attempts >= MAX_ATTEMPTS) {
      this.newNumberChallenges.delete(userId);
      throw new ForbiddenException('Trop de tentatives, redemande un envoi');
    }
    if (hashCode(code) !== challenge.codeHash) {
      challenge.attempts += 1;
      throw new ForbiddenException('Code invalide');
    }

    // Remplacement immédiat, comme demandé.
    const [updated] = await db
      .update(user)
      .set({ phoneNumber: challenge.newNumber, phoneNumberVerified: true })
      .where(eq(user.id, userId))
      .returning();

    this.newNumberChallenges.delete(userId);
    this.oldNumberConfirmedAt.delete(userId);

    return { phoneNumber: updated!.phoneNumber };
  }
}
