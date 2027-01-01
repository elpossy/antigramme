import { createAuthClient } from 'better-auth/react';
import { phoneNumberClient, inferAdditionalFields } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_URL,
  plugins: [
    phoneNumberClient(),
    // Type les champs de profil sur session.user (miroir de packages/auth).
    inferAdditionalFields({
      user: {
        firstName: { type: 'string', required: false, input: false },
        lastName: { type: 'string', required: false, input: false },
        username: { type: 'string', required: false, input: false },
      },
    }),
  ],
});

export const { useSession } = authClient;
