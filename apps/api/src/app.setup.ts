import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MAX_MEDIA_BYTES, SESSION_COOKIE } from '@strativu/shared';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { clientContextMiddleware } from './common/client-context.js';
import { AppConfigService } from './config/app-config.service.js';

export const API_PREFIX = 'api/v1';

/**
 * Global HTTP setup shared by main.ts and the e2e tests, so tests exercise the real
 * prefix, CORS, security headers and body limits.
 */
export function configureApp(app: NestExpressApplication): INestApplication {
  const config = app.get(AppConfigService);

  const hops = config.get('TRUST_PROXY');
  if (hops > 0) app.set('trust proxy', hops);

  app.setGlobalPrefix(API_PREFIX);
  app.use(helmet());
  app.use(cookieParser());
  app.use(clientContextMiddleware(config));
  app.useBodyParser('json', { limit: '50kb' });
  // Admin image uploads (POST admin/media) arrive as the raw request body.
  app.useBodyParser('raw', { type: 'image/*', limit: MAX_MEDIA_BYTES + 1024 });
  // The web app normally reaches the API through its own /api/v1 proxy (same origin), so CORS
  // only matters for direct cross-origin calls. Credentials allow the session cookie.
  app.enableCors({
    origin: config.get('CORS_ORIGINS'),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
    maxAge: 600,
  });
  app.enableShutdownHooks();

  if (config.get('SWAGGER_ENABLED')) {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle('Strativu Community API')
        .setDescription('Public API for the Strativu Community website.')
        .setVersion('1.0')
        .addCookieAuth(SESSION_COOKIE)
        .build(),
    );
    SwaggerModule.setup('api/docs', app, document);
  }

  return app;
}
