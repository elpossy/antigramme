import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { UsersService } from './users.service';
import { CompleteProfileDto } from './dto/complete-profile.dto';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('check-username')
  async checkUsername(@Query('username') username: string) {
    return { available: await this.usersService.isUsernameAvailable(username) };
  }

  @Patch('me/profile')
  completeProfile(@Session() session: UserSession, @Body() dto: CompleteProfileDto) {
    return this.usersService.completeProfile(session.user.id, dto);
  }

  // Doit rester après les routes statiques ci-dessus (check-username, me/profile) —
  // sinon NestJS tenterait de les matcher comme des :id.
  @Get(':id')
  getProfile(@Param('id') id: string) {
    return this.usersService.getPublicProfile(id);
  }
}
