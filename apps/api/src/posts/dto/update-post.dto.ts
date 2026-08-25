import { createZodDto } from 'nestjs-zod';
import { updatePostSchema } from '@mon-app/shared';

export class UpdatePostDto extends createZodDto(updatePostSchema) {}
