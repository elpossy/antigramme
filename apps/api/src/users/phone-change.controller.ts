import { Body, Controller, Post } from '@nestjs/common';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { PhoneChangeService } from './phone-change.service';
import { ConfirmCodeDto } from './dto/confirm-code.dto';
import { RequestNewNumberDto } from './dto/request-new-number.dto';

@Controller('users/me/phone-change')
export class PhoneChangeController {
  constructor(private readonly phoneChangeService: PhoneChangeService) {}

  @Post('request-old')
  requestOld(@Session() session: UserSession) {
    return this.phoneChangeService.requestOldNumberReverification(session.user.id);
  }

  @Post('confirm-old')
  confirmOld(@Session() session: UserSession, @Body() dto: ConfirmCodeDto) {
    return this.phoneChangeService.confirmOldNumber(session.user.id, dto.code);
  }

  @Post('request-new')
  requestNew(@Session() session: UserSession, @Body() dto: RequestNewNumberDto) {
    return this.phoneChangeService.requestNewNumberVerification(session.user.id, dto.newPhoneNumber);
  }

  @Post('confirm-new')
  confirmNew(@Session() session: UserSession, @Body() dto: ConfirmCodeDto) {
    return this.phoneChangeService.confirmNewNumber(session.user.id, dto.code);
  }
}
