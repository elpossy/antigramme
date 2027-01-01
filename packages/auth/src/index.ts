import { betterAuth } from 'better-auth';
import { phoneNumber } from 'better-auth/plugins';
import { Pool } from 'pg';
import { randomUUID } from 'crypto';
import { deliverOTP } from './otp-delivery';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL manquant (voir .env.example à la racine)');
}
if (!process.env.BETTER_AUTH_SECRET) {
  throw new Error('BETTER_AUTH_SECRET manquant (voir .env.example à la racine)');
}

const hasGoogle = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET;
const hasApple = process.env.APPLE_CLIENT_ID && process.env.APPLE_CLIENT_SECRET;

export const auth = betterAuth({
  // Connexion Postgres directe — locale ou Supabase selon DATABASE_URL, jamais
  // via le SDK/service Auth de Supabase.
  database: new Pool({ connectionString: process.env.DATABASE_URL }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3333',

  // apps/web et apps/mobile appellent apps/api depuis d'autres origines
  trustedOrigins: (process.env.CORS_ORIGINS ?? '').split(',').filter(Boolean),

  user: {
    additionalFields: {
      // Facultatif désormais : le compte est utilisable dès l'OTP + mot de
      // passe, sans forcer un écran de profil obligatoire derrière.
      firstName: { type: 'string', required: false, input: false },
      lastName: { type: 'string', required: false, input: false },
      // input: false : modifiable uniquement via PATCH /users/me/profile (validé).
      username: { type: 'string', required: false, input: false },
      // Unicité gérée par nous : additionalFields ne supporte pas encore de
      // contrainte "unique" native (better-auth/better-auth#1248, encore
      // ouverte). Contrainte UNIQUE ajoutée manuellement en DB, voir
      // packages/auth/migrations/001_username_unique.sql — à exécuter une
      // fois après `auth:migrate`.
    },
  },

  // Génère un username par défaut à la création du compte (ex: renard_a1b2c3d4)
  // — l'utilisateur peut le changer plus tard via PATCH /users/me/profile,
  // mais n'est jamais bloqué avant
  // (la colonne reste ainsi toujours remplie, sans être exigée du client).
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          return {
            data: {
              ...user,
              username: `renard_${randomUUID().replaceAll('-', '').slice(0, 12)}`,
            },
          };
        },
      },
    },
  },

  socialProviders: {
    // Vide tant que les credentials ne sont pas renseignés dans .env —
    // évite un crash au démarrage tant qu'on n'a pas encore configuré Google/Apple.
    ...(hasGoogle
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          },
        }
      : {}),
    ...(hasApple
      ? {
          apple: {
            clientId: process.env.APPLE_CLIENT_ID!,
            clientSecret: process.env.APPLE_CLIENT_SECRET!,
            appBundleIdentifier: process.env.APPLE_APP_BUNDLE_ID,
          },
        }
      : {}),
  },

  plugins: [
    phoneNumber({
      // Recommandation officielle Better Auth : ne pas attendre sendOTP, sinon
      // le temps de réponse varie selon la latence de l'envoi SMS — ce qui
      // peut fuiter si un numéro existe déjà (timing side-channel). On laisse
      // tourner en tâche de fond et on logue les erreurs séparément.
      sendOTP: ({ phoneNumber, code }) => {
        deliverOTP(phoneNumber, code).catch((err) => {
          console.error(`Échec envoi OTP pour ${phoneNumber} :`, err);
        });
      },

      // Flow demandé : téléphone → OTP → (compte créé + session ouverte) →
      // l'utilisateur choisit un mot de passe → connexions futures en
      // téléphone + mot de passe, sans repasser par l'OTP.
      //
      // Email 100% factice et inerte — jamais montré, jamais utilisé comme
      // vraie coordonnée. Confirmé sur le tracker Better Auth (issue "Make
      // email field optional", encore ouverte) : la colonne email est
      // NOT NULL + UNIQUE en dur dans le cœur de la librairie, aucun moyen
      // actuel de la laisser vide pour un compte "phone only". Suffixée par
      // un identifiant aléatoire (pas l'id du compte — il n'existe pas encore
      // à cet instant, getTempEmail sert justement à créer le compte) pour
      // rester unique sans réexposer le numéro de téléphone dans un autre champ.
      signUpOnVerification: {
        getTempEmail: () => `undefined+${randomUUID()}@pink.com`,
        getTempName: (phoneNumber) => phoneNumber,
      },
    }),
  ],
});

export { peekDebugOTP, deliverOTP } from './otp-delivery';
