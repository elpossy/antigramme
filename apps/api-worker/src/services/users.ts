import { and, eq, ne } from 'drizzle-orm';
import type { Db } from '../db';
import { user } from '../schema';
import { BadRequest, Conflict, NotFound } from '../errors';
import type { Auth } from '../auth';
import type { CompleteProfileInput } from '@mon-app/shared';

export class UsersService {
  constructor(private db: Db) {}

  async setPassword(auth: Auth, headers: Headers, newPassword: string) {
    try {
      await auth.api.setPassword({ body: { newPassword }, headers });
    } catch (err: any) {
      if (err?.body?.code === 'PASSWORD_ALREADY_SET') {
        throw Conflict('Ce compte a déjà un mot de passe');
      }
      throw BadRequest(err?.body?.message ?? 'Impossible de définir le mot de passe');
    }
    return { status: true };
  }

  async getPublicProfile(id: string) {
    const [row] = await this.db
      .select({ id: user.id, username: user.username, firstName: user.firstName, lastName: user.lastName })
      .from(user)
      .where(eq(user.id, id));
    if (!row) throw NotFound('Utilisateur introuvable');
    return row;
  }

  async isUsernameAvailable(username: string, excludeUserId?: string) {
    const [row] = await this.db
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
      throw Conflict('Ce username est déjà pris');
    }
    try {
      const [updated] = await this.db
        .update(user)
        .set({ firstName: input.firstName, lastName: input.lastName, username: input.username })
        .where(eq(user.id, userId))
        .returning();
      return updated;
    } catch (err: any) {
      if (err?.code === '23505') throw Conflict('Ce username est déjà pris');
      throw err;
    }
  }
}
