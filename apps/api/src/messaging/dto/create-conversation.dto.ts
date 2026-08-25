import { createZodDto } from 'nestjs-zod';
import { createConversationSchema } from '@mon-app/shared';

export class CreateConversationDto extends createZodDto(createConversationSchema) {}
