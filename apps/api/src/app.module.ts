import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { ZodValidationPipe } from 'nestjs-zod';
import { auth } from '@mon-app/auth';
import { DebugOtpController } from './auth/debug-otp.controller';
import { PostsModule } from './posts/posts.module';
import { CommentsModule } from './comments/comments.module';
import { LikesModule } from './likes/likes.module';
import { FollowsModule } from './follows/follows.module';
import { FriendshipsModule } from './friendships/friendships.module';
import { MessagingModule } from './messaging/messaging.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule.forRoot({ auth }),
    // Guard global activé par défaut pour REST — ne couvre PAS les WebSocket
    // Gateways (voir messaging.gateway.ts, qui déclare son propre @UseGuards).
    PostsModule,
    CommentsModule,
    LikesModule,
    FollowsModule,
    FriendshipsModule,
    MessagingModule,
    UsersModule,
  ],
  controllers: [DebugOtpController],
  providers: [
    // Valide automatiquement tout DTO créé avec createZodDto (nestjs-zod),
    // sur toutes les routes, sans avoir à répéter @UsePipes partout.
    { provide: APP_PIPE, useClass: ZodValidationPipe },
  ],
})
export class AppModule {}
