import { Module } from '@nestjs/common';
import { ConversationsController } from './conversations.controller';
import { MessagingService } from './messaging.service';
import { MessagingGateway } from './messaging.gateway';

@Module({
  controllers: [ConversationsController],
  providers: [MessagingService, MessagingGateway],
})
export class MessagingModule {}
