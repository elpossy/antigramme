import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { PhoneChangeController } from './phone-change.controller';
import { PhoneChangeService } from './phone-change.service';

@Module({
  controllers: [UsersController, PhoneChangeController],
  providers: [UsersService, PhoneChangeService],
})
export class UsersModule {}
