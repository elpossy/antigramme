import { createZodDto } from 'nestjs-zod';
import { createCommentSchema } from '@mon-app/shared';

export class CreateCommentDto extends createZodDto(createCommentSchema) {}
