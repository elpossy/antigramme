import { createZodDto } from 'nestjs-zod';
import { paginationQuerySchema } from '@mon-app/shared';

export class ListMessagesQueryDto extends createZodDto(paginationQuerySchema) {}
