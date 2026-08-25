import { Controller, Get, NotFoundException, Query } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { peekDebugOTP } from '@mon-app/auth';

/**
 * Actif uniquement quand AUTH_MODE=debug (voir packages/auth/src/otp-delivery.ts,
 * qui refuse même de démarrer si AUTH_MODE=debug et NODE_ENV=production sont
 * réunis). Le frontend appellera ceci juste après avoir déclenché l'envoi de
 * l'OTP, pour l'afficher directement dans le UI sans consommer de crédit SMS.
 */
@Controller('auth/debug')
export class DebugOtpController {
  @Get('otp')
  @AllowAnonymous()
  getOTP(@Query('phone') phone: string) {
    if (process.env.AUTH_MODE !== 'debug') {
      throw new NotFoundException();
    }
    const code = peekDebugOTP(phone);
    if (!code) {
      throw new NotFoundException('Aucun OTP en attente pour ce numéro');
    }
    return { phone, code };
  }
}
