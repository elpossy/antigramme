import { createZodDto } from 'nestjs-zod';
import { listCommentsQuerySchema } from '@mon-app/shared';

export class ListCommentsQueryDto extends createZodDto(listCommentsQuerySchema) {}
