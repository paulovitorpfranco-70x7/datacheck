import { DataSourceOptions } from 'typeorm';
import { RefreshTokenOrmEntity } from '../infrastructure/auth/persistence/refresh-token.orm-entity';
import { StoreOrmEntity } from '../infrastructure/auth/persistence/store.orm-entity';
import { UserOrmEntity } from '../infrastructure/auth/persistence/user.orm-entity';
import { Notification } from '../modules/notifications/entities/notification.entity';
import { Batch, Product } from '../modules/products/entities';
import { Withdrawal } from '../modules/withdrawals/entities/withdrawal.entity';

/**
 * Configuração única do banco, usada pela API, pelas migrations, pelos scripts
 * e pelos testes. O schema só muda por migration.
 */
export function buildDatabaseConfig(env: NodeJS.ProcessEnv = process.env): DataSourceOptions {
    return {
        type: 'postgres',
        ...(env.DATABASE_URL
            ? { url: env.DATABASE_URL, ssl: { rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED !== 'false' } }
            : {
                host: env.DB_HOST || 'localhost',
                port: parseInt(env.DB_PORT || '5432', 10),
                username: env.DB_USERNAME || 'postgres',
                password: env.DB_PASSWORD,
                database: env.DB_DATABASE || 'datacheck',
            }),
        entities: [Product, Batch, Withdrawal, UserOrmEntity, RefreshTokenOrmEntity, StoreOrmEntity, Notification],
        synchronize: false,
    };
}
