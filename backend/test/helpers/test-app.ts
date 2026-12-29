import { randomUUID } from 'crypto';
import * as path from 'path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '@/app.module';
import { configureApp } from '@/app.setup';
import { ITokenService, TOKEN_SERVICE } from '@/application/auth/ports/token-service';
import { buildDatabaseConfig } from '@/config/database.config';
import { UserRole } from '@/core/auth/value-objects/user-role.vo';
import { StoreOrmEntity } from '@/infrastructure/auth/persistence/store.orm-entity';
import { UserOrmEntity } from '@/infrastructure/auth/persistence/user.orm-entity';
import { Batch, Product } from '@/modules/products/entities';

export const PASSWORD = 'Senha@Teste1';

type Person =
    | 'supervisorA' | 'managerA1' | 'employeeA1' | 'coworkerA1' | 'managerA2' | 'employeeA2'
    | 'supervisorB' | 'managerB1';

type StoreName = 'A1' | 'A2' | 'B1';

/**
 * Duas empresas: A, com as lojas A1 e A2, e B, com a loja B1.
 */
const PEOPLE: Record<Person, { role: UserRole; tenant: 'A' | 'B'; store: StoreName | null; matricula: string }> = {
    supervisorA: { role: UserRole.SUPERVISOR, tenant: 'A', store: null, matricula: 'A-1' },
    managerA1: { role: UserRole.STORE_MANAGER, tenant: 'A', store: 'A1', matricula: 'A-2' },
    employeeA1: { role: UserRole.EMPLOYEE, tenant: 'A', store: 'A1', matricula: 'A-3' },
    coworkerA1: { role: UserRole.EMPLOYEE, tenant: 'A', store: 'A1', matricula: 'A-4' },
    managerA2: { role: UserRole.STORE_MANAGER, tenant: 'A', store: 'A2', matricula: 'A-5' },
    employeeA2: { role: UserRole.EMPLOYEE, tenant: 'A', store: 'A2', matricula: 'A-6' },
    supervisorB: { role: UserRole.SUPERVISOR, tenant: 'B', store: null, matricula: 'B-1' },
    managerB1: { role: UserRole.STORE_MANAGER, tenant: 'B', store: 'B1', matricula: 'B-2' },
};

export class TestApp {
    readonly tenants = { A: randomUUID(), B: randomUUID() };
    readonly stores: Record<StoreName, string> = { A1: randomUUID(), A2: randomUUID(), B1: randomUUID() };
    readonly users = {} as Record<Person, string>;
    readonly products = {} as Record<'A' | 'B', string>;
    readonly ean = '2000000000015';

    private constructor(
        readonly app: INestApplication,
        readonly db: DataSource,
    ) { }

    /** Sobe a API com o schema das migrations e dados novos. */
    static async start(): Promise<TestApp> {
        const setup = new DataSource({
            ...buildDatabaseConfig(),
            migrations: [path.resolve(__dirname, '../../src/migrations/*.ts')],
        });
        await setup.initialize();
        await setup.dropDatabase();
        await setup.runMigrations();
        await setup.destroy();

        const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
        const app = moduleRef.createNestApplication({ logger: false });
        configureApp(app);
        await app.init();

        const testApp = new TestApp(app, app.get(DataSource));
        await testApp.seed();
        return testApp;
    }

    async stop(): Promise<void> {
        await this.app.close();
    }

    /** Token assinado pela própria API, com o contexto da pessoa. */
    tokenFor(person: Person): string {
        const { role, tenant, store } = PEOPLE[person];
        return this.sign({
            sub: this.users[person],
            role,
            tenantId: this.tenants[tenant],
            storeId: store ? this.stores[store] : null,
        });
    }

    sign(payload: Parameters<ITokenService['sign']>[0]): string {
        return this.app.get<ITokenService>(TOKEN_SERVICE).sign(payload);
    }

    matriculaOf(person: Person): string {
        return PEOPLE[person].matricula;
    }

    /** Cliente HTTP já autenticado: `as('managerA1').get('/batches')` */
    as(person: Person) {
        return this.withToken(this.tokenFor(person));
    }

    withToken(token: string) {
        const server = this.app.getHttpServer();
        const auth = (test: request.Test) => test.set('Authorization', `Bearer ${token}`);
        return {
            get: (url: string) => auth(request(server).get(url)),
            post: (url: string, body: object = {}) => auth(request(server).post(url)).send(body),
            patch: (url: string, body: object = {}) => auth(request(server).patch(url)).send(body),
            put: (url: string, body: object = {}) => auth(request(server).put(url)).send(body),
            delete: (url: string) => auth(request(server).delete(url)),
        };
    }

    anonymous() {
        return request(this.app.getHttpServer());
    }

    /** Grava um lote direto no banco, em nome de alguém que tem loja. */
    async createBatch(owner: Person, data: Partial<Batch> = {}): Promise<Batch> {
        const { tenant, store } = PEOPLE[owner];
        return this.db.getRepository(Batch).save({
            productId: this.products[tenant],
            quantity: 100,
            expirationDate: inDays(200),
            batchNumber: `LOTE-${randomUUID().slice(0, 8)}`,
            tenantId: this.tenants[tenant],
            storeId: this.stores[store!],
            createdByUserId: this.users[owner],
            ...data,
        } as Batch);
    }

    async stockOf(batchId: string): Promise<number> {
        return (await this.db.getRepository(Batch).findOneByOrFail({ id: batchId })).quantity;
    }

    private async seed(): Promise<void> {
        await this.db.getRepository(StoreOrmEntity).save(
            (Object.keys(this.stores) as StoreName[]).map((name) => ({
                id: this.stores[name],
                name: `Loja ${name}`,
                tenantId: this.tenants[name[0] as 'A' | 'B'],
                active: true,
            })),
        );

        const passwordHash = await bcrypt.hash(PASSWORD, 4);
        for (const [person, { role, tenant, store, matricula }] of Object.entries(PEOPLE)) {
            const user = await this.db.getRepository(UserOrmEntity).save({
                name: person,
                matricula,
                role,
                passwordHash,
                tenantId: this.tenants[tenant],
                storeId: store ? this.stores[store] : null,
                active: true,
            });
            this.users[person as Person] = user.id;
        }

        // Mesmo EAN nas duas empresas, com custos diferentes
        for (const [tenant, averageCost] of [['A', 4.5], ['B', 6]] as const) {
            const product = await this.db.getRepository(Product).save({
                tenantId: this.tenants[tenant],
                ean: this.ean,
                description: 'Dipirona 500mg 10 comprimidos',
                averageCost,
                stockCurve: 'A' as const,
            });
            this.products[tenant] = product.id;
        }
    }
}

export function inDays(days: number): string {
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
