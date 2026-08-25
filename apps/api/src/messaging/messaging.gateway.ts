import { Logger, UseGuards } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AuthGuard, Session, UserSession } from '@thallesp/nestjs-better-auth';
import { sendMessageSchema } from '@mon-app/shared';
import { MessagingService } from './messaging.service';

// Un seul process NestJS (apps/api sur Railway, pas du serverless) : les
// rooms Socket.io en mémoire suffisent. Le jour où apps/api tourne sur
// plusieurs instances, il faudra l'adaptateur Redis de Socket.io pour que
// la diffusion traverse les instances — pas la peine avant d'en avoir besoin.
@WebSocketGateway({
  path: '/ws',
  cors: {
    origin: (process.env.CORS_ORIGINS ?? '').split(',').filter(Boolean),
    credentials: true,
  },
})
@UseGuards(AuthGuard)
export class MessagingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(MessagingGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(private readonly messagingService: MessagingService) {}

  handleConnection(@ConnectedSocket() client: Socket) {
    // AuthGuard a déjà rejeté la connexion si la session est invalide —
    // arriver ici veut dire que le client est authentifié.
    this.logger.log(`Client connecté : ${client.id}`);
  }

  handleDisconnect(@ConnectedSocket() client: Socket) {
    this.logger.log(`Client déconnecté : ${client.id}`);
  }

  @SubscribeMessage('conversation:join')
  async joinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
    @Session() session: UserSession,
  ) {
    const allowed = await this.messagingService.isParticipant(data.conversationId, session.user.id);
    if (!allowed) return { error: 'Tu ne fais pas partie de cette conversation' };

    client.join(`conversation:${data.conversationId}`);
    return { joined: data.conversationId };
  }

  @SubscribeMessage('message:send')
  async sendMessage(@MessageBody() data: unknown, @Session() session: UserSession) {
    const parsed = sendMessageSchema.safeParse(data);
    if (!parsed.success) return { error: 'Payload invalide' };

    const message = await this.messagingService.sendMessage(
      parsed.data.conversationId,
      session.user.id,
      parsed.data.content,
    );

    this.server.to(`conversation:${parsed.data.conversationId}`).emit('message:new', message);
    return { sent: message!.id };
  }
}
