import { OnGatewayConnection, WebSocketGateway, WebSocketServer, SubscribeMessage, MessageBody, ConnectedSocket } from '@nestjs/websockets';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { fromNodeHeaders } from 'better-auth/node';
import type { Server, Socket } from 'socket.io';
import { auth } from '@mon-app/auth';
import { sendMessageSchema } from '@mon-app/shared';
import { MessagingService } from './messaging.service';

// Rooms en mémoire : suffisant avec une seule instance d'apps/api.
// L'authentification est faite ici, à la connexion puis à chaque envoi
// (@AllowAnonymous désactive seulement le guard global, prévu pour HTTP).
@AllowAnonymous()
@WebSocketGateway({
  path: '/ws',
  cors: {
    origin: (origin: string, done: (err: Error | null, ok?: boolean) => void) =>
      done(null, (process.env.CORS_ORIGINS ?? '').split(',').includes(origin)),
    credentials: true,
  },
})
export class MessagingGateway implements OnGatewayConnection {
  @WebSocketServer()
  server: Server;

  constructor(private readonly messagingService: MessagingService) {}

  private async userId(client: Socket) {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(client.handshake.headers) });
    return session?.user.id;
  }

  async handleConnection(client: Socket) {
    const userId = await this.userId(client);
    if (!userId) return client.disconnect(true);
    // Room personnelle : reçoit les messages de toutes ses conversations.
    await client.join(`user:${userId}`);
  }

  @SubscribeMessage('message:send')
  async sendMessage(@ConnectedSocket() client: Socket, @MessageBody() data: unknown) {
    const userId = await this.userId(client);
    if (!userId) return { error: 'Session expirée' };
    const parsed = sendMessageSchema.safeParse(data);
    if (!parsed.success) return { error: 'Message invalide' };

    const { conversationId, content } = parsed.data;
    try {
      const message = await this.messagingService.sendMessage(conversationId, userId, content);
      const ids = await this.messagingService.participantIds(conversationId);
      this.server.to(ids.map((id) => `user:${id}`)).emit('message:new', message);
      return { sent: message!.id };
    } catch {
      return { error: "Impossible d'envoyer le message" };
    }
  }
}
