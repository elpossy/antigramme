import { Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { FollowsService } from './follows.service';
import { ListConnectionsQueryDto } from './dto/list-connections-query.dto';

@Controller('users/:userId')
export class FollowsController {
  constructor(private readonly followsService: FollowsService) {}

  @Post('follow')
  follow(@Param('userId') userId: string, @Session() session: UserSession) {
    return this.followsService.follow(session.user.id, userId);
  }

  @Delete('follow')
  unfollow(@Param('userId') userId: string, @Session() session: UserSession) {
    return this.followsService.unfollow(session.user.id, userId);
  }

  @Get('followers')
  followers(@Param('userId') userId: string, @Query() query: ListConnectionsQueryDto) {
    return this.followsService.listFollowers(userId, query);
  }

  @Get('following')
  following(@Param('userId') userId: string, @Query() query: ListConnectionsQueryDto) {
    return this.followsService.listFollowing(userId, query);
  }

  @Get('follow-status')
  async status(@Param('userId') userId: string, @Session() session: UserSession) {
    return { following: await this.followsService.isFollowing(session.user.id, userId) };
  }
}
