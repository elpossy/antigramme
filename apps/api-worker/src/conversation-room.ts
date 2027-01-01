/// <reference types="@cloudflare/workers-types" />
import { DurableObject } from 'cloudflare:workers';
import { sendMessageSchema } from '@mon-app/shared';
import type { Env } from './env';
import { getDb } from './db';
import { MessagingService } from './services/messaging';

/**
 * Équivalent Workers de MessagingGateway (Socket.IO) :
 * - 1 Durable Object par conversation, WebSocket avec hibernation
 * - protocole JSON proche de Socket.IO : {event, data, ackId?}
 *   événements entrants : conversation:join, message:send
 *   événements sortants : message:new, ack {ackId, data}
 * - l'auth est vérifiée à l'upgrade (cookie Better Auth) dans index.ts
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
    const userId = url.searchParams.get('userId') ?? '';
    const conversationId = this.ctx.id.name ?? '';
    if (!conversationId) return new Response('Bad Request', { status: 400 });

    // Vérification d'appartenance (même règle que le gateway NestJS)
    const messaging = new MessagingService(getDb(this.env));
    const allowed = await messaging.isParticipant(conversationId, userId);
    if (!allowed) return new Response('Forbidden', { status: 403 });

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    this.ctx.acceptWebSocket(server, [userId]);
    server.serializeAttachment({ userId, conversationId });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws: WebSocket, message: string | ArrayBuffer) {
    const att = ws.deserializeAttachment() as { userId: string; conversationId: string } | null;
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

    if (parsed.event === 'conversation:join') {
      const data = parsed.data as { conversationId?: string };
      if (data?.conversationId !== att.conversationId) {
        return reply({ error: 'Tu ne fais pas partie de cette conversation' });
      }
      return reply({ joined: att.conversationId });
    }

    if (parsed.event === 'message:send') {
      const check = sendMessageSchema.safeParse(parsed.data);
      if (!check.success) return reply({ error: 'Payload invalide' });
      if (check.data.conversationId !== att.conversationId) {
        return reply({ error: 'Tu ne fais pas partie de cette conversation' });
      }
      try {
        const messaging = new MessagingService(getDb(this.env));
        const saved = await messaging.sendMessage(att.conversationId, att.userId, check.data.content);
        this.ctx.getWebSockets().forEach((sock) => {
          sock.send(JSON.stringify({ event: 'message:new', data: saved }));
        });
        return reply({ sent: saved!.id });
      } catch (e) {
        return reply({ error: e instanceof Error ? e.message : 'Erreur envoi message' });
      }
    }
  }

  async webSocketClose() {}
  async webSocketError() {}
}
