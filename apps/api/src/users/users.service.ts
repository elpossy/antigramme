import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { db, user } from '@mon-app/db';
import { and, eq, ne } from 'drizzle-orm';
import type { CompleteProfileInput } from '@mon-app/shared';

@Injectable()
export class UsersService {
  async getPublicProfile(id: string) {
    const [row] = await db
      .select({ id: user.id, username: user.username, firstName: user.firstName, lastName: user.lastName })
      .from(user)
      .where(eq(user.id, id));
    if (!row) throw new NotFoundException('Utilisateur introuvable');
    return row;
  }

  async isUsernameAvailable(username: string, excludeUserId?: string) {
    const [row] = await db
      .select({ id: user.id })
      .from(user)
      .where(
        excludeUserId
          ? and(eq(user.username, username), ne(user.id, excludeUserId))
          : eq(user.username, username),
      );
    return !row;
  }

  async completeProfile(userId: string, input: CompleteProfileInput) {
    if (!(await this.isUsernameAvailable(input.username, userId))) {
      throw new ConflictException('Ce username est déjà pris');
    }

    try {
      const [updated] = await db
        .update(user)
        .set({ firstName: input.firstName, lastName: input.lastName, username: input.username })
        .where(eq(user.id, userId))
        .returning();
      return updated;
    } catch (err: any) {
      // Dernier rempart contre une course entre le check ci-dessus et cet
      // update — voir la contrainte UNIQUE ajoutée manuellement en DB
      // (packages/auth/migrations/001_username_unique.sql). Code Postgres
      // 23505 = violation de contrainte unique.
      if (err?.code === '23505') {
        throw new ConflictException('Ce username est déjà pris');
      }
      throw err;
    }
  }
}
