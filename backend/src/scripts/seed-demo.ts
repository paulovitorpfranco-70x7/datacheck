/**
 * Dados de demonstração
 *
 * Cria uma empresa fictícia com duas lojas, quatro usuários, produtos, lotes em
 * todas as faixas de validade e algumas retiradas. Nada aqui é real.
 *
 * Uso: npm run migration:run && npm run seed:demo
 *
 * Pode rodar de novo: apaga e recria só os dados desta empresa.
 */

import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { DataSource, EntityManager } from 'typeorm';
import dataSourceFromEnv from '../config/typeorm-cli.config';
import { UserRole } from '../core/auth/value-objects/user-role.vo';
import { StoreOrmEntity } from '../infrastructure/auth/persistence/store.orm-entity';
import { UserOrmEntity } from '../infrastructure/auth/persistence/user.orm-entity';
import { Notification } from '../modules/notifications/entities/notification.entity';
import { Batch, Product } from '../modules/products/entities';
import { Withdrawal } from '../modules/withdrawals/entities/withdrawal.entity';

const TENANT_ID = 'd0000000-0000-4000-8000-000000000001';
const STORE_CENTRO_ID = 'd0000000-0000-4000-8000-000000000011';
const STORE_PRAIA_ID = 'd0000000-0000-4000-8000-000000000012';
const DEMO_PASSWORD = 'Demo@1234';

const USERS = [
    { matricula: '1000', name: 'Marina Supervisora', role: UserRole.SUPERVISOR, storeId: null },
    { matricula: '2001', name: 'Rui Gerente', role: UserRole.STORE_MANAGER, storeId: STORE_CENTRO_ID },
    { matricula: '3001', name: 'Bia Vendedora', role: UserRole.EMPLOYEE, storeId: STORE_CENTRO_ID },
    { matricula: '3002', name: 'Leo Vendedor', role: UserRole.EMPLOYEE, storeId: STORE_PRAIA_ID },
];

const PRODUCTS: Array<{ ean: string; description: string; stockCurve: 'A' | 'B' | 'C'; averageCost: number }> = [
    { ean: '2000000000015', description: 'Dipirona 500mg 10 comprimidos', stockCurve: 'A', averageCost: 4.2 },
    { ean: '2000000000022', description: 'Paracetamol 750mg 20 comprimidos', stockCurve: 'A', averageCost: 7.9 },
    { ean: '2000000000039', description: 'Losartana 50mg 30 comprimidos', stockCurve: 'A', averageCost: 9.5 },
    { ean: '2000000000046', description: 'Amoxicilina 500mg 21 capsulas', stockCurve: 'B', averageCost: 18.3 },
    { ean: '2000000000053', description: 'Loratadina 10mg 12 comprimidos', stockCurve: 'B', averageCost: 6.8 },
    { ean: '2000000000060', description: 'Omeprazol 20mg 28 capsulas', stockCurve: 'B', averageCost: 11.4 },
    { ean: '2000000000077', description: 'Vitamina C 1g 10 comprimidos', stockCurve: 'C', averageCost: 8.7 },
    { ean: '2000000000084', description: 'Soro fisiologico 500ml', stockCurve: 'C', averageCost: 5.1 },
];

/** produto, loja, quem cadastrou, quantidade, dias até vencer */
const BATCHES: Array<[number, string, string, number, number]> = [
    [0, STORE_CENTRO_ID, '3001', 12, -9],
    [3, STORE_CENTRO_ID, '3001', 4, -2],
    [1, STORE_CENTRO_ID, '3001', 45, 20],
    [6, STORE_CENTRO_ID, '3001', 5, 20],
    [4, STORE_CENTRO_ID, '2001', 18, 27],
    [2, STORE_CENTRO_ID, '3001', 30, 55],
    [5, STORE_CENTRO_ID, '2001', 22, 80],
    [7, STORE_CENTRO_ID, '3001', 40, 210],
    [2, STORE_CENTRO_ID, '3001', 60, 340],
    [0, STORE_PRAIA_ID, '3002', 9, -5],
    [5, STORE_PRAIA_ID, '3002', 33, 14],
    [4, STORE_PRAIA_ID, '3002', 10, 70],
    [1, STORE_PRAIA_ID, '3002', 50, 260],
];

function daysFromNow(days: number): string {
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function clearDemo(manager: EntityManager): Promise<void> {
    await manager.delete(Notification, { tenantId: TENANT_ID });
    await manager.delete(Withdrawal, { tenantId: TENANT_ID });
    await manager.delete(Batch, { tenantId: TENANT_ID });
    await manager.delete(Product, { tenantId: TENANT_ID });
    await manager.delete(UserOrmEntity, { tenantId: TENANT_ID });
    await manager.delete(StoreOrmEntity, { tenantId: TENANT_ID });
}

export async function seedDemo(dataSource: DataSource): Promise<void> {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

    await dataSource.transaction(async (manager) => {
        await clearDemo(manager);

        await manager.save(StoreOrmEntity, [
            { id: STORE_CENTRO_ID, name: 'Loja Centro (exemplo)', tenantId: TENANT_ID, active: true },
            { id: STORE_PRAIA_ID, name: 'Loja Praia (exemplo)', tenantId: TENANT_ID, active: true },
        ]);

        const userIds = new Map<string, string>();
        for (const user of USERS) {
            const id = randomUUID();
            userIds.set(user.matricula, id);
            await manager.insert(UserOrmEntity, {
                id,
                ...user,
                tenantId: TENANT_ID,
                passwordHash,
                active: true,
            });
        }

        const products = await manager.save(Product, PRODUCTS.map((product) => manager.create(Product, { ...product, tenantId: TENANT_ID })));
        const batches = await manager.save(Batch, BATCHES.map(([product, storeId, author, quantity, days], index) =>
            manager.create(Batch, {
                productId: products[product]!.id,
                storeId,
                tenantId: TENANT_ID,
                createdByUserId: userIds.get(author)!,
                quantity,
                expirationDate: daysFromNow(days),
                batchNumber: `DEMO-${String(index + 1).padStart(3, '0')}`,
            }),
        ));

        const base = { tenantId: TENANT_ID, storeId: STORE_CENTRO_ID, withdrawnBy: 'Bia Vendedora' };
        await manager.save(Withdrawal, [
            { ...base, batchId: batches[0]!.id, withdrawnQuantity: 6, withdrawnDate: daysFromNow(-8), reason: 'expired', status: 'discarded' },
            { ...base, batchId: batches[1]!.id, withdrawnQuantity: 3, withdrawnDate: daysFromNow(-1), reason: 'expired', status: 'withdrawn' },
            {
                ...base,
                batchId: batches[4]!.id,
                withdrawnQuantity: 5,
                withdrawnDate: daysFromNow(-4),
                reason: 'expiring',
                status: 'returned',
                returnedQuantity: 5,
                returnedDate: daysFromNow(-3),
                returnedBy: 'Rui Gerente',
                returnReason: 'Promoção no balcão',
            },
        ].map((withdrawal) => manager.create(Withdrawal, withdrawal as Partial<Withdrawal>)));

        await manager.save(Notification, [
            manager.create(Notification, {
                tenantId: TENANT_ID,
                userId: userIds.get('2001')!,
                title: '2 lotes vencidos na loja',
                message: 'Dipirona 500mg e Amoxicilina 500mg precisam sair da área de vendas.',
                type: 'expired',
            }),
        ]);
    });
}

async function run() {
    if (process.env.NODE_ENV === 'production') {
        throw new Error('Os dados de demonstração não podem ser criados em produção');
    }

    await dataSourceFromEnv.initialize();
    try {
        await seedDemo(dataSourceFromEnv);
    } finally {
        await dataSourceFromEnv.destroy();
    }

    console.log('Dados de demonstração criados. Entre com a matrícula e a senha abaixo:');
    for (const user of USERS) {
        console.log(`  ${user.matricula}  ${DEMO_PASSWORD}  ${user.name}`);
    }
}

if (require.main === module) {
    run().catch((error) => {
        console.error('Não foi possível criar os dados:', error.message);
        process.exit(1);
    });
}
