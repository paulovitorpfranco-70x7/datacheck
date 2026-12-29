/**
 * Entrada da API na Vercel.
 *
 * Adapta a aplicação NestJS para uma função serverless. A aplicação é criada
 * uma vez e reaproveitada enquanto a instância estiver ativa.
 */

import 'reflect-metadata';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../backend/src/app.module';
import { configureApp, initErrorTracking, setupSwagger } from '../backend/src/app.setup';

let cachedApp: INestApplication | null = null;

async function getApp(): Promise<INestApplication> {
    if (cachedApp) {
        return cachedApp;
    }

    initErrorTracking();

    const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
    app.setGlobalPrefix('api');
    configureApp(app);
    setupSwagger(app);
    await app.init();

    cachedApp = app;
    return app;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
    const app = await getApp();
    return app.getHttpAdapter().getInstance()(req, res);
}
