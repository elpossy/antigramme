import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { ListPostsQueryDto } from './dto/list-posts-query.dto';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Post()
  create(@Session() session: UserSession, @Body() dto: CreatePostDto) {
    return this.postsService.create(session.user.id, dto);
  }

  @Get()
  list(@Query() query: ListPostsQueryDto) {
    return this.postsService.list(query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.postsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Session() session: UserSession, @Body() dto: UpdatePostDto) {
    return this.postsService.update(id, session.user.id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Session() session: UserSession) {
    return this.postsService.remove(id, session.user.id);
  }
}
