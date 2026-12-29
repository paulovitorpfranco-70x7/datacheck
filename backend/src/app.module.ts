import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { buildDatabaseConfig } from './config/database.config';
import { ProductsModule } from './modules/products/products.module';
import { WithdrawalsModule } from './modules/withdrawals/withdrawals.module';
import { AuthModule } from './presentation/auth/auth.module';
import { HealthModule } from './presentation/health/health.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ScheduleModule } from '@nestjs/schedule';
import { TenantContextInterceptor } from './presentation/auth/interceptors/tenant-context.interceptor';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            envFilePath: '.env',
        }),
        // Limite geral de requisições
        ThrottlerModule.forRoot([{
            name: 'default',
            ttl: 60000,  // 1 minuto
            limit: 100,  // 100 requests por minuto
        }]),
        TypeOrmModule.forRootAsync({
            // Lido aqui, e não no import, para o ConfigModule carregar o .env antes
            useFactory: () => buildDatabaseConfig(),
        }),
        ScheduleModule.forRoot(),
        ProductsModule,
        WithdrawalsModule,
        AuthModule,
        NotificationsModule,
        HealthModule,
    ],
    providers: [
        {
            provide: APP_INTERCEPTOR,
            useClass: TenantContextInterceptor,
        },
        {
            provide: APP_GUARD,
            useClass: ThrottlerGuard,
        },
    ],
})
export class AppModule { }
