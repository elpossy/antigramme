import { createZodDto } from 'nestjs-zod';
import { confirmCodeSchema } from '@mon-app/shared';

export class ConfirmCodeDto extends createZodDto(confirmCodeSchema) {}
