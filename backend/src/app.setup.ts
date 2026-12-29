import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as Sentry from '@sentry/node';
import helmet from 'helmet';
import { GlobalExceptionFilter } from './shared/filters/global-exception.filter';

const LOCAL_ORIGINS = ['http://localhost:5173', 'http://localhost:8080'];

/**
 * Configuração única da aplicação.
 *
 * Usada pelo servidor local (main.ts), pela função da Vercel (api/index.ts) e
 * pelos testes, para que os três se comportem do mesmo jeito.
 */
export function configureApp(app: INestApplication): void {
    app.use(helmet());
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalPipes(new ValidationPipe({
        whitelist: true, // descarta campos que não estão no DTO, como tenantId
        transform: true,
        transformOptions: { enableImplicitConversion: false },
    }));

    app.enableCors({
        origin: process.env.CORS_ORIGIN
            ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
            : LOCAL_ORIGINS,
        credentials: true,
    });
}

export function setupSwagger(app: INestApplication): void {
    const config = new DocumentBuilder()
        .setTitle('DataCheck API')
        .setDescription('Controle de validade e perdas para farmácias')
        .setVersion('1.0')
        .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'JWT-auth')
        .build();

    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
}

export function initErrorTracking(): boolean {
    if (!process.env.SENTRY_DSN) {
        return false;
    }

    Sentry.init({
        dsn: process.env.SENTRY_DSN,
        environment: process.env.NODE_ENV || 'development',
        beforeSend(event) {
            if (event.request?.headers) {
                delete event.request.headers.authorization;
                delete event.request.headers.cookie;
            }
            return event;
        },
    });

    return true;
}
