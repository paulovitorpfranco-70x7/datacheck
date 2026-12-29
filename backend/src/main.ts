import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp, initErrorTracking, setupSwagger } from './app.setup';

async function bootstrap() {
    const logger = new Logger('Bootstrap');

    if (!initErrorTracking()) {
        logger.warn('SENTRY_DSN não definido: erros não são enviados ao Sentry');
    }

    const app = await NestFactory.create(AppModule);
    configureApp(app);
    setupSwagger(app);

    const port = process.env.PORT || 3000;
    await app.listen(port);

    logger.log(`API em http://localhost:${port} (documentação em /api/docs)`);
}

bootstrap();
