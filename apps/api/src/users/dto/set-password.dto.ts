import { createZodDto } from 'nestjs-zod';
import { setPasswordSchema } from '@mon-app/shared';

export class SetPasswordDto extends createZodDto(setPasswordSchema) {}
