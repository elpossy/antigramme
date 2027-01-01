import { z } from 'zod';

// Format volontairement strict : lettres/chiffres/underscore, 3 à 20
// caractères — évite les soucis d'affichage/URL plus tard.
export const usernameSchema = z
  .string()
  .min(3)
  .max(20)
  .regex(/^[a-zA-Z0-9_]+$/, 'Lettres, chiffres et underscore uniquement');

export const completeProfileSchema = z.object({
  firstName: z.string().max(50).optional(),
  lastName: z.string().max(50).optional(),
  username: usernameSchema,
});

export const setPasswordSchema = z.object({
  newPassword: z.string().min(8).max(128),
});

export type CompleteProfileInput = z.infer<typeof completeProfileSchema>;
