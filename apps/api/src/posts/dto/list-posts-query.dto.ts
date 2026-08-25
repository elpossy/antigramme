import { createZodDto } from 'nestjs-zod';
import { listPostsQuerySchema } from '@mon-app/shared';

export class ListPostsQueryDto extends createZodDto(listPostsQuerySchema) {}
