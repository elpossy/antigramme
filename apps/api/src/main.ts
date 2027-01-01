import './env';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  // bodyParser: false — @thallesp/nestjs-better-auth gère le parsing du body
  // pour les routes d'auth lui-même, et réactive automatiquement les parsers
  // par défaut pour le reste de l'app.
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? '').split(',').filter(Boolean),
    credentials: true, // nécessaire pour les cookies de session Better Auth (web)
  });

  const port = process.env.PORT ?? 3333;
  await app.listen(port);
  console.log(`apps/api démarré sur http://localhost:${port}`);
}
bootstrap();
