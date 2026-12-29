/**
 * Script standalone para executar verificação de vencimentos
 * Usado pelo GitHub Actions CRON
 */
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { ExpirationCheckerJob } from '../modules/notifications/jobs/expiration-checker.job';
import { Logger } from '@nestjs/common';

async function bootstrap() {
    const logger = new Logger('CronScript');

    logger.log('🚀 Iniciando verificação manual de vencimentos...');

    try {
        // Cria contexto NestJS temporário
        const app = await NestFactory.createApplicationContext(AppModule, {
            logger: ['error', 'warn', 'log'],
        });

        // Obtém o job
        const expirationChecker = app.get(ExpirationCheckerJob);

        // Executa verificação
        await expirationChecker.handleDailyCheck();

        logger.log('✅ Verificação concluída com sucesso!');

        // Fecha aplicação
        await app.close();
        process.exit(0);
    } catch (error) {
        logger.error('❌ Erro ao executar verificação:', error);
        process.exit(1);
    }
}

bootstrap();
