import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { CommentsService } from './comments.service';
import { CreateCommentDto } from './dto/create-comment.dto';
import { ListCommentsQueryDto } from './dto/list-comments-query.dto';

@Controller()
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Post('posts/:postId/comments')
  create(
    @Param('postId') postId: string,
    @Session() session: UserSession,
    @Body() dto: CreateCommentDto,
  ) {
    return this.commentsService.create(postId, session.user.id, dto);
  }

  @Get('posts/:postId/comments')
  list(@Param('postId') postId: string, @Query() query: ListCommentsQueryDto) {
    return this.commentsService.list(postId, query);
  }

  @Delete('comments/:id')
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.commentsService.remove(id, session.user.id);
  }
}
