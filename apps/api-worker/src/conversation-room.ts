/// <reference types="@cloudflare/workers-types" />
import { DurableObject } from 'cloudflare:workers';
import { sendMessageSchema } from '@mon-app/shared';
import type { Env } from './env';
import { getDb } from './db';
import { MessagingService } from './services/messaging';

/**
 * Équivalent Workers du MessagingGateway NestJS (version alignée) :
 * - 1 Durable Object par UTILISATEUR (room personnelle `user:<id>`) : reçoit
 *   les messages de toutes ses conversations, comme `client.join(user:<id>)`.
 * - l'auth est vérifiée à l'upgrade (cookie Better Auth) dans index.ts ;
 *   ici on revérifie l'appartenance du socket à la room (attachment).
 * - protocole JSON : {event, data, ackId?}
 *   entrants : message:send {conversationId, content}
 *   sortants : message:new <message>  (diffusé à tous les participants)
 * L'event conversation:join historique reste accepté (no-op renvoyant joined)
 * pour compatibilité avec les anciens clients.
 */
export class ConversationRoom extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(
      '{"ping":true}',
      '{"pong":true}',
    ));
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    // Endpoint interne de diffusion (appelé par les autres rooms via le binding).
    if (url.pathname === '/broadcast' && request.method === 'POST') {
      const message = await request.json().catch(() => null);
      if (message) {
        const payload = JSON.stringify({ event: 'message:new', data: message });
        this.ctx.getWebSockets().forEach((sock) => {
          try { sock.send(payload); } catch { /* socket fermé */ }
        });
      }
      return new Response(null, { status: 204 });
    }

    const userId = url.searchParams.get('userId') ?? '';
    const roomUserId = this.ctx.id.name ?? '';
    if (!userId || !roomUserId || userId !== roomUserId) {
      return new Response('Forbidden', { status: 403 });
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server, [userId]);
    server.serializeAttachment({ userId });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    const att = ws.deserializeAttachment() as { userId: string } | null;
    if (!att) return;
    let parsed: { event?: string; data?: unknown; ackId?: string };
    try {
      parsed = JSON.parse(String(message));
    } catch {
      return;
    }
    const reply = (data: unknown) => {
      if (parsed.ackId !== undefined) ws.send(JSON.stringify({ ackId: parsed.ackId, data }));
    };

    // Compat anciens clients : join explicite devenu no-op.
    if (parsed.event === 'conversation:join') {
      const data = parsed.data as { conversationId?: string };
      return reply({ joined: data?.conversationId });
    }

    if (parsed.event === 'message:send') {
      const check = sendMessageSchema.safeParse(parsed.data);
      if (!check.success) return reply({ error: 'Message invalide' });
      const { conversationId, content } = check.data;
      try {
        const messaging = new MessagingService(getDb(this.env));
        const saved = await messaging.sendMessage(conversationId, att.userId, content);
        const ids = await messaging.participantIds(conversationId);
        // Diffusion aux rooms personnelles de chaque participant.
        await Promise.all(
          ids.map(async (id) => {
            const stub = this.env.CONVERSATIONS.getByName(id);
            await stub.fetch(new Request('https://room.internal/broadcast', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(saved),
            }));
          }),
        );
        return reply({ sent: saved!.id });
      } catch {
        return reply({ error: "Impossible d'envoyer le message" });
      }
    }
  }

  async webSocketClose() {}
  async webSocketError() {}
}
