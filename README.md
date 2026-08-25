# mon-app

Réseau social tout-en-un. Backend NestJS + Better Auth d'abord, frontend ensuite.

## Stack

- **apps/api** — NestJS. REST + (bientôt) WebSocket Gateway pour la messagerie, unifiés dans un seul process. Auth via Better Auth (OTP téléphone, Google/Apple), déployé sur Railway.
- **apps/web** — à venir (Vite + React, SPA statique, déployé sur Vercel).
- **apps/mobile** — à venir (Flutter, scaffoldé en local).
- **packages/db** — schéma Drizzle (Postgres) + client. Générique : local ou Supabase selon `DATABASE_URL`.
- **packages/auth** — instance Better Auth partagée entre apps/api et (plus tard) apps/mobile.

## Démarrer en local

1. `pnpm install`
2. Copier `.env.example` → `.env`. En dev, seul `BETTER_AUTH_SECRET` doit être rempli (n'importe quelle chaîne aléatoire).
3. `docker compose up -d` — lance Postgres en local sur le port 5432.
4. `pnpm --filter @mon-app/auth auth:migrate` — crée les tables `user` / `session` / `account` / `verification` (avec les champs de profil `firstName`/`lastName`/`username` via additionalFields).
5. `psql "$DATABASE_URL" -f packages/auth/migrations/001_username_unique.sql` — ajoute la contrainte d'unicité sur `username` (Better Auth ne le fait pas nativement pour les additionalFields).
6. `pnpm --filter @mon-app/db db:generate && pnpm --filter @mon-app/db db:migrate` — crée les tables de l'app (posts, comments, likes, follows, friendships, conversations, messages).
7. `pnpm --filter @mon-app/api dev` — démarre l'API sur http://localhost:3333.
8. Dans un autre terminal : copier `apps/web/.env.example` → `apps/web/.env`, puis `pnpm --filter @mon-app/web dev` — démarre le frontend sur http://localhost:3000.

## Mode debug (idée : tester sans dépenser de crédit SMS)

`AUTH_MODE=debug` dans `.env` (valeur par défaut). Les OTP ne sont jamais envoyés par SMS — récupérables via `GET /auth/debug/otp?phone=...`. Refuse de démarrer si `NODE_ENV=production` est défini en même temps (garde de sécurité, voir `packages/auth/src/otp-delivery.ts`).

## Flow d'authentification (téléphone + mot de passe)

1. `authClient.phoneNumber.sendOtp({ phoneNumber })` — envoie l'OTP (voir `AUTH_MODE` ci-dessus)
2. `authClient.phoneNumber.verify({ phoneNumber, code })` — vérifie le code. Crée le compte s'il n'existe pas encore **et ouvre déjà une session** (`signUpOnVerification`)
3. `authClient.setPassword({ newPassword })` — pendant que cette session est active, définit le mot de passe du compte
4. Le compte est déjà pleinement utilisable à ce stade — `username` par défaut auto-généré (`renard_{id}`), `firstName`/`lastName` vides. `authClient.updateUser({ firstName, lastName, username })` — facultatif, à tout moment, pour compléter le profil. Rien n'est obligatoire ici. `username` vérifiable au préalable via `GET /users/check-username?username=...`
5. Connexions suivantes : `authClient.signIn.phoneNumber({ phoneNumber, password })` — plus besoin d'OTP

`email` reste `undefined+{numéro}@pink.com` (placeholder technique, jamais montré) tant que l'utilisateur n'a pas de vrai flow email — pas encore construit, viendra avec une vraie infra d'envoi (comme Termii pour les SMS).

Google/Apple : câblés dans `packages/auth/src/index.ts` mais désactivés tant qu'aucune credential n'est renseignée — prévu pour la prod, pas cette étape.

## Changer de numéro de téléphone

Flow volontairement en 2 étapes obligatoires, pas géré par Better Auth (mécanisme maison, `apps/api/src/users/phone-change.service.ts`) :

1. `POST /users/me/phone-change/request-old` — envoie un OTP sur le numéro **actuel**
2. `POST /users/me/phone-change/confirm-old` — vérifie ce code (prouve que l'utilisateur contrôle toujours son numéro actuel). Ouvre une fenêtre de 10 min pour finir l'étape suivante
3. `POST /users/me/phone-change/request-new` — envoie un OTP sur le **nouveau** numéro (refusé si l'étape 2 n'a pas été validée récemment)
4. `POST /users/me/phone-change/confirm-new` — vérifie ce code et remplace immédiatement l'ancien numéro par le nouveau en DB

## Basculer sur Supabase plus tard

`DATABASE_URL` pointe vers le Postgres local par défaut. Pour basculer sur Supabase, change uniquement cette variable (pointer vers leur pooler Supavisor, port 6543) — rien dans le code n'en dépend, voir `packages/db/src/client.ts`.
