import { Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { FriendshipsService } from './friendships.service';
import { ListConnectionsQueryDto } from './dto/list-connections-query.dto';

@Controller()
export class FriendshipsController {
  constructor(private readonly friendshipsService: FriendshipsService) {}

  @Post('users/:userId/friend-request')
  send(@Param('userId') userId: string, @Session() session: UserSession) {
    return this.friendshipsService.sendRequest(session.user.id, userId);
  }

  @Post('users/:userId/friend-request/accept')
  accept(@Param('userId') userId: string, @Session() session: UserSession) {
    return this.friendshipsService.acceptFrom(session.user.id, userId);
  }

  @Delete('users/:userId/friend-request')
  remove(@Param('userId') userId: string, @Session() session: UserSession) {
    return this.friendshipsService.remove(session.user.id, userId);
  }

  @Get('users/:userId/friends')
  friends(@Param('userId') userId: string, @Query() query: ListConnectionsQueryDto) {
    return this.friendshipsService.listFriends(userId, query);
  }

  @Get('users/:userId/friend-status')
  async status(@Param('userId') userId: string, @Session() session: UserSession) {
    return { status: await this.friendshipsService.getStatus(session.user.id, userId) };
  }

  @Get('me/friend-requests')
  pendingReceived(@Session() session: UserSession) {
    return this.friendshipsService.listPendingReceived(session.user.id);
  }

  @Get('me/friend-suggestions')
  suggestions(@Session() session: UserSession) {
    return this.friendshipsService.suggestions(session.user.id);
  }
}
