import { createZodDto } from 'nestjs-zod';
import { createPostSchema } from '@mon-app/shared';

export class CreatePostDto extends createZodDto(createPostSchema) {}
