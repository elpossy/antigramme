import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { LikesService } from './likes.service';

@Controller('posts/:postId/likes')
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @Post()
  like(@Param('postId') postId: string, @Session() session: UserSession) {
    return this.likesService.like(postId, session.user.id);
  }

  @Delete()
  unlike(@Param('postId') postId: string, @Session() session: UserSession) {
    return this.likesService.unlike(postId, session.user.id);
  }

  @Get()
  summary(@Param('postId') postId: string, @Session() session: UserSession) {
    return this.likesService.summary(postId, session.user.id);
  }
}
