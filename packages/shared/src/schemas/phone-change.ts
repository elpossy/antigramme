import { z } from 'zod';

export const confirmCodeSchema = z.object({
  code: z.string().length(6).regex(/^\d+$/),
});

export const requestNewNumberSchema = z.object({
  newPhoneNumber: z.string().min(8).max(20),
});

export type ConfirmCodeInput = z.infer<typeof confirmCodeSchema>;
export type RequestNewNumberInput = z.infer<typeof requestNewNumberSchema>;
