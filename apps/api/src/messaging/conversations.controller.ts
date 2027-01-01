import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { MessagingService } from './messaging.service';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { ListMessagesQueryDto } from './dto/list-messages-query.dto';

@Controller('conversations')
export class ConversationsController {
  constructor(private readonly messagingService: MessagingService) {}

  @Post()
  create(@Session() session: UserSession, @Body() dto: CreateConversationDto) {
    return this.messagingService.createConversation(session.user.id, dto.participantIds);
  }

  @Get()
  list(@Session() session: UserSession) {
    return this.messagingService.listMyConversations(session.user.id);
  }

  @Post(':id/read')
  read(@Param('id', ParseUUIDPipe) id: string, @Session() session: UserSession) {
    return this.messagingService.markRead(id, session.user.id);
  }

  @Get(':id/messages')
  messages(
    @Param('id') id: string,
    @Session() session: UserSession,
    @Query() query: ListMessagesQueryDto,
  ) {
    return this.messagingService.listMessages(id, session.user.id, query.cursor, query.limit);
  }
}
