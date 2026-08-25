import { createZodDto } from 'nestjs-zod';
import { paginationQuerySchema } from '@mon-app/shared';

export class ListConnectionsQueryDto extends createZodDto(paginationQuerySchema) {}
