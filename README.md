# Antigramme

Réseau social : API NestJS (`apps/api`) et web React/Vite (`apps/web`). L'app mobile Flutter reste à faire.

## Démarrer en local

Prérequis : Node 22.12 ou plus, pnpm 9, Docker.

1. `pnpm install`
2. Copier `.env.example` → `.env`, et `apps/web/.env.example` → `apps/web/.env`.
3. `docker compose up -d` (Postgres sur le port 5432)
4. `pnpm db:setup` (toutes les migrations, dans le bon ordre)
5. `pnpm dev` (API sur http://localhost:3333, web sur http://localhost:3000)

Le front lit directement les sources de `packages/shared`. L'API utilise les packages compilés : après une modification dans `packages/`, relancer `pnpm dev`.

TypeScript est volontairement en 6.0 : la CLI Nest ne fonctionne pas avec TypeScript 7.1.

## Mode debug (idée : tester sans dépenser de crédit SMS)

`AUTH_MODE=debug` dans `.env` (valeur par défaut). Les OTP ne sont jamais envoyés par SMS — récupérables via `GET /auth/debug/otp?phone=...`. Refuse de démarrer si `NODE_ENV=production` est défini en même temps (garde de sécurité, voir `packages/auth/src/otp-delivery.ts`).

## Flow d'authentification (téléphone + mot de passe)

1. `authClient.phoneNumber.sendOtp({ phoneNumber })` — envoie l'OTP (voir `AUTH_MODE` ci-dessus)
2. `authClient.phoneNumber.verify({ phoneNumber, code })` — vérifie le code. Crée le compte s'il n'existe pas encore **et ouvre déjà une session** (`signUpOnVerification`)
3. `POST /users/me/password` — définit le mot de passe pendant cette session (Better Auth n'expose pas `setPassword` au navigateur)
4. Le compte est utilisable : `username` auto-généré (`renard_…`). `PATCH /users/me/profile` complète prénom, nom et username, sans obligation.
5. Connexions suivantes : `authClient.signIn.phoneNumber({ phoneNumber, password })`

`email` reste un placeholder technique `undefined+{aléatoire}@pink.com`, jamais montré.

Google/Apple : câblés dans `packages/auth/src/index.ts` mais désactivés tant qu'aucune credential n'est renseignée — prévu pour la prod, pas cette étape.

## Changer de numéro de téléphone

Flow volontairement en 2 étapes obligatoires, pas géré par Better Auth (mécanisme maison, `apps/api/src/users/phone-change.service.ts`) :

1. `POST /users/me/phone-change/request-old` — envoie un OTP sur le numéro **actuel**
2. `POST /users/me/phone-change/confirm-old` — vérifie ce code (prouve que l'utilisateur contrôle toujours son numéro actuel). Ouvre une fenêtre de 10 min pour finir l'étape suivante
3. `POST /users/me/phone-change/request-new` — envoie un OTP sur le **nouveau** numéro (refusé si l'étape 2 n'a pas été validée récemment)
4. `POST /users/me/phone-change/confirm-new` — vérifie ce code et remplace immédiatement l'ancien numéro par le nouveau en DB

## Basculer sur Supabase plus tard

`DATABASE_URL` pointe vers le Postgres local par défaut. Pour basculer sur Supabase, change uniquement cette variable (pointer vers leur pooler Supavisor, port 6543) — rien dans le code n'en dépend, voir `packages/db/src/client.ts`.
