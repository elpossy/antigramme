import type { z } from 'zod';
import {
  createPostSchema,
  updatePostSchema,
  listPostsQuerySchema,
  createCommentSchema,
  listCommentsQuerySchema,
  paginationQuerySchema,
  createConversationSchema,
  completeProfileSchema,
  confirmCodeSchema,
  requestNewNumberSchema,
  setPasswordSchema,
} from '@mon-app/shared';
import type { Env } from './env';
import type { Db } from './db';
import { HttpError, NotFound, Unauthorized } from './errors';
import { PostsService } from './services/posts';
import { CommentsService } from './services/comments';
import { LikesService } from './services/likes';
import { FollowsService } from './services/follows';
import { FriendshipsService } from './services/friendships';
import { MessagingService } from './services/messaging';
import { UsersService } from './services/users';
import { PhoneChangeService } from './services/phone-change';
import type { Auth } from './auth';

type Ctx = {
  env: Env;
  db: Db;
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
  userId: string | null;
  headers: Headers;
  auth: Auth;
};

function parse<S extends z.ZodTypeAny>(schema: S, data: unknown): z.infer<S> {
  const r = schema.safeParse(data);
  if (!r.success) {
    throw new HttpError(400, r.error.issues.map((i) => i.message).join(', ') || 'Payload invalide');
  }
  return r.data;
}

function requireUser(ctx: Ctx): string {
  if (!ctx.userId) throw Unauthorized();
  return ctx.userId;
}

type Route = {
  method: string;
  pattern: string;
  auth: boolean;
  handler: (ctx: Ctx) => Promise<unknown> | unknown;
};

function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/').filter(Boolean);
  const s = path.split('/').filter(Boolean);
  if (p.length !== s.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i]!.startsWith(':')) params[p[i]!.slice(1)] = decodeURIComponent(s[i]!);
    else if (p[i] !== s[i]) return null;
  }
  return params;
}

const queryObj = (q: URLSearchParams) => Object.fromEntries(q.entries());

export const routes: Route[] = [
  // Posts (lecture publique, écriture authentifiée — comme dans NestJS)
  { method: 'POST', pattern: '/posts', auth: true, handler: (c) => new PostsService(c.db).create(requireUser(c), parse(createPostSchema, c.body)) },
  { method: 'GET', pattern: '/posts', auth: false, handler: (c) => new PostsService(c.db).list(parse(listPostsQuerySchema, queryObj(c.query))) },
  { method: 'GET', pattern: '/posts/:id', auth: false, handler: (c) => new PostsService(c.db).findOne(c.params.id!) },
  { method: 'PATCH', pattern: '/posts/:id', auth: true, handler: (c) => new PostsService(c.db).update(c.params.id!, requireUser(c), parse(updatePostSchema, c.body)) },
  { method: 'DELETE', pattern: '/posts/:id', auth: true, handler: (c) => new PostsService(c.db).remove(c.params.id!, requireUser(c)) },

  // Comments
  { method: 'POST', pattern: '/posts/:postId/comments', auth: true, handler: (c) => new CommentsService(c.db).create(c.params.postId!, requireUser(c), parse(createCommentSchema, c.body)) },
  { method: 'GET', pattern: '/posts/:postId/comments', auth: false, handler: (c) => new CommentsService(c.db).list(c.params.postId!, parse(listCommentsQuerySchema, queryObj(c.query))) },
  { method: 'DELETE', pattern: '/comments/:id', auth: true, handler: (c) => new CommentsService(c.db).remove(c.params.id!, requireUser(c)) },

  // Likes
  { method: 'POST', pattern: '/posts/:postId/likes', auth: true, handler: (c) => new LikesService(c.db).like(c.params.postId!, requireUser(c)) },
  { method: 'DELETE', pattern: '/posts/:postId/likes', auth: true, handler: (c) => new LikesService(c.db).unlike(c.params.postId!, requireUser(c)) },
  { method: 'GET', pattern: '/posts/:postId/likes', auth: true, handler: (c) => new LikesService(c.db).summary(c.params.postId!, requireUser(c)) },

  // Follows
  { method: 'POST', pattern: '/users/:userId/follow', auth: true, handler: (c) => new FollowsService(c.db).follow(requireUser(c), c.params.userId!) },
  { method: 'DELETE', pattern: '/users/:userId/follow', auth: true, handler: (c) => new FollowsService(c.db).unfollow(requireUser(c), c.params.userId!) },
  { method: 'GET', pattern: '/users/:userId/followers', auth: false, handler: (c) => new FollowsService(c.db).listFollowers(c.params.userId!, parse(paginationQuerySchema, queryObj(c.query))) },
  { method: 'GET', pattern: '/users/:userId/following', auth: false, handler: (c) => new FollowsService(c.db).listFollowing(c.params.userId!, parse(paginationQuerySchema, queryObj(c.query))) },
  { method: 'GET', pattern: '/users/:userId/follow-status', auth: true, handler: async (c) => ({ following: await new FollowsService(c.db).isFollowing(requireUser(c), c.params.userId!) }) },

  // Friendships
  { method: 'POST', pattern: '/users/:userId/friend-request', auth: true, handler: (c) => new FriendshipsService(c.db).sendRequest(requireUser(c), c.params.userId!) },
  { method: 'POST', pattern: '/users/:userId/friend-request/accept', auth: true, handler: (c) => new FriendshipsService(c.db).acceptFrom(requireUser(c), c.params.userId!) },
  { method: 'DELETE', pattern: '/users/:userId/friend-request', auth: true, handler: (c) => new FriendshipsService(c.db).remove(requireUser(c), c.params.userId!) },
  { method: 'GET', pattern: '/users/:userId/friends', auth: false, handler: (c) => new FriendshipsService(c.db).listFriends(c.params.userId!, parse(paginationQuerySchema, queryObj(c.query))) },
  { method: 'GET', pattern: '/users/:userId/friend-status', auth: true, handler: async (c) => ({ status: await new FriendshipsService(c.db).getStatus(requireUser(c), c.params.userId!) }) },
  { method: 'GET', pattern: '/me/friend-requests', auth: true, handler: (c) => new FriendshipsService(c.db).listPendingReceived(requireUser(c)) },
  { method: 'GET', pattern: '/me/friend-suggestions', auth: true, handler: (c) => new FriendshipsService(c.db).suggestions(requireUser(c)) },

  // Messaging (REST)
  { method: 'POST', pattern: '/conversations', auth: true, handler: (c) => new MessagingService(c.db).createConversation(requireUser(c), parse(createConversationSchema, c.body).participantIds) },
  { method: 'GET', pattern: '/conversations', auth: true, handler: (c) => new MessagingService(c.db).listMyConversations(requireUser(c)) },
  { method: 'POST', pattern: '/conversations/:id/read', auth: true, handler: (c) => new MessagingService(c.db).markRead(c.params.id!, requireUser(c)) },
  { method: 'GET', pattern: '/conversations/:id/messages', auth: true, handler: async (c) => { const q = parse(paginationQuerySchema, queryObj(c.query)); return new MessagingService(c.db).listMessages(c.params.id!, requireUser(c), q.cursor, q.limit); } },

  // Users
  { method: 'GET', pattern: '/users/check-username', auth: false, handler: async (c) => ({ available: await new UsersService(c.db).isUsernameAvailable(c.query.get('username') ?? '') }) },
  { method: 'PATCH', pattern: '/users/me/profile', auth: true, handler: (c) => new UsersService(c.db).completeProfile(requireUser(c), parse(completeProfileSchema, c.body)) },
  { method: 'POST', pattern: '/users/me/password', auth: true, handler: (c) => new UsersService(c.db).setPassword(c.auth, c.headers, parse(setPasswordSchema, c.body).newPassword) },
  { method: 'GET', pattern: '/users/:id', auth: false, handler: (c) => new UsersService(c.db).getPublicProfile(c.params.id!) },

  // Phone change
  { method: 'POST', pattern: '/users/me/phone-change/request-old', auth: true, handler: (c) => new PhoneChangeService(c.db, c.env).requestOldNumberReverification(requireUser(c)) },
  { method: 'POST', pattern: '/users/me/phone-change/confirm-old', auth: true, handler: (c) => new PhoneChangeService(c.db, c.env).confirmOldNumber(requireUser(c), parse(confirmCodeSchema, c.body).code) },
  { method: 'POST', pattern: '/users/me/phone-change/request-new', auth: true, handler: (c) => new PhoneChangeService(c.db, c.env).requestNewNumberVerification(requireUser(c), parse(requestNewNumberSchema, c.body).newPhoneNumber) },
  { method: 'POST', pattern: '/users/me/phone-change/confirm-new', auth: true, handler: (c) => new PhoneChangeService(c.db, c.env).confirmNewNumber(requireUser(c), parse(confirmCodeSchema, c.body).code) },
];

export function findRoute(method: string, path: string) {
  for (const r of routes) {
    if (r.method !== method) continue;
    const params = match(r.pattern, path);
    if (params) return { route: r, params };
  }
  return null;
}

export function notFoundRoute() {
  return NotFound('Route introuvable');
}
