import { createZodDto } from 'nestjs-zod';
import { requestNewNumberSchema } from '@mon-app/shared';

export class RequestNewNumberDto extends createZodDto(requestNewNumberSchema) {}
