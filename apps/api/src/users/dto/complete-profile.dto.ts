import { createZodDto } from 'nestjs-zod';
import { completeProfileSchema } from '@mon-app/shared';

export class CompleteProfileDto extends createZodDto(completeProfileSchema) {}
