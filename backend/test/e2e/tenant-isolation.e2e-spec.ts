import { Batch } from '@/modules/products/entities';
import { UserRole } from '@/core/auth/value-objects/user-role.vo';
import { TestApp } from '../helpers/test-app';

/**
 * Isolamento entre empresas e lojas.
 *
 * O filtro é feito nas consultas da API, não por regras do banco (RLS).
 * Por isso cada rota que lê ou altera dados precisa de um teste aqui.
 */
describe('Isolamento entre empresas e lojas', () => {
    let t: TestApp;
    let batchA1: Batch;
    let batchA2: Batch;
    let batchB1: Batch;

    beforeAll(async () => {
        t = await TestApp.start();
        batchA1 = await t.createBatch('managerA1');
        batchA2 = await t.createBatch('managerA2');
        batchB1 = await t.createBatch('managerB1');
    });

    afterAll(() => t?.stop());

    const ids = (body: any): string[] => body.data.map((item: { id: string }) => item.id);

    describe('listagem de lotes', () => {
        it('gerente vê só a própria loja', async () => {
            const { body } = await t.as('managerA1').get('/batches').expect(200);
            expect(ids(body)).toEqual([batchA1.id]);
        });

        it('supervisor vê todas as lojas da empresa e nenhuma de outra', async () => {
            const { body } = await t.as('supervisorA').get('/batches').expect(200);
            expect(ids(body).sort()).toEqual([batchA1.id, batchA2.id].sort());
        });

        it('colaborador vê só o que cadastrou', async () => {
            const own = await t.createBatch('employeeA1');
            const { body } = await t.as('employeeA1').get('/batches').expect(200);
            expect(ids(body)).toEqual([own.id]);
            await t.db.getRepository(Batch).delete(own.id);
        });

        it('as estatísticas seguem o mesmo limite', async () => {
            const manager = await t.as('managerA1').get('/batches/stats').expect(200);
            const supervisor = await t.as('supervisorA').get('/batches/stats').expect(200);
            expect(manager.body.total).toBe(1);
            expect(supervisor.body.total).toBe(2);
        });
    });

    describe('acesso direto pelo id', () => {
        it.each([
            ['gerente de outra empresa', 'managerB1'],
            ['supervisor de outra empresa', 'supervisorB'],
            ['gerente de outra loja', 'managerA2'],
            ['colaborador que não cadastrou o lote', 'employeeA1'],
        ] as const)('%s recebe 404 ao ler, alterar e excluir', async (_label, person) => {
            const client = t.as(person);
            await client.get(`/batches/${batchA1.id}`).expect(404);
            await client.patch(`/batches/${batchA1.id}`, { quantity: 1 }).expect(404);
            await client.delete(`/batches/${batchA1.id}`).expect(404);
            expect(await t.stockOf(batchA1.id)).toBe(100);
        });

        it('a resposta é igual para lote de outra empresa e lote inexistente', async () => {
            const other = await t.as('managerA1').get(`/batches/${batchB1.id}`).expect(404);
            const missing = await t.as('managerA1').get('/batches/00000000-0000-4000-8000-000000000000').expect(404);
            expect(other.body.message).toBe(missing.body.message);
        });

        it('quem é dono do lote consegue ler e alterar', async () => {
            const { body } = await t.as('managerA1').get(`/batches/${batchA1.id}`).expect(200);
            expect(body.data.id).toBe(batchA1.id);
            await t.as('supervisorA').patch(`/batches/${batchA2.id}`, { quantity: 90 }).expect(200);
            expect(await t.stockOf(batchA2.id)).toBe(90);
        });
    });

    describe('retiradas', () => {
        const withdrawal = (batchId: string) => ({
            batchId,
            withdrawnQuantity: 5,
            withdrawnDate: '2026-01-15',
            reason: 'Vencido',
        });

        it('ninguém retira de um lote de outra empresa ou loja', async () => {
            await t.as('managerB1').post('/withdrawals', withdrawal(batchA1.id)).expect(404);
            await t.as('managerA2').post('/withdrawals', withdrawal(batchA1.id)).expect(404);
            expect(await t.stockOf(batchA1.id)).toBe(100);
        });

        it('retirada de uma loja não aparece nem muda por outra', async () => {
            const { body } = await t.as('managerA1').post('/withdrawals', withdrawal(batchA1.id)).expect(201);
            const id = body.data.id;

            for (const person of ['managerA2', 'managerB1', 'supervisorB'] as const) {
                const list = await t.as(person).get('/withdrawals').expect(200);
                expect(ids(list.body)).not.toContain(id);
                await t.as(person).get(`/withdrawals/${id}`).expect(404);
                await t.as(person).patch(`/withdrawals/${id}/discard`).expect(404);
            }

            const supervisor = await t.as('supervisorA').get('/withdrawals').expect(200);
            expect(ids(supervisor.body)).toContain(id);
        });
    });

    describe('origem da empresa e da loja', () => {
        it('ignora empresa e loja enviadas no corpo', async () => {
            const { body } = await t.as('managerA1').post('/batches', {
                ean: t.ean,
                quantity: 10,
                expirationDate: '2030-12-31',
                tenantId: t.tenants.B,
                storeId: t.stores.B1,
            }).expect(201);

            const saved = await t.db.getRepository(Batch).findOneByOrFail({ id: body.data.id });
            expect(saved.tenantId).toBe(t.tenants.A);
            expect(saved.storeId).toBe(t.stores.A1);
        });

        it.each([
            '/batches', '/batches/stats', '/batches/urgent', '/batches/stats-by-curve', '/batches/staff-ranking',
            '/batches/trend', '/withdrawals', '/withdrawals/stats', '/users', '/stores', '/notifications',
            '/products', '/products/stats', '/products/2000000000015',
        ])('login sem empresa recebe 403 em GET %s', async (url) => {
            const token = t.sign({ sub: t.users.managerA1, role: UserRole.STORE_MANAGER, tenantId: null, storeId: t.stores.A1 });
            await t.withToken(token).get(url).expect(403);
        });

        it('supervisor não cadastra lote, porque não pertence a uma loja', async () => {
            await t.as('supervisorA')
                .post('/batches', { ean: t.ean, quantity: 10, expirationDate: '2030-12-31' })
                .expect(403);
        });
    });

    describe('lojas', () => {
        it('cada empresa vê e altera só as próprias lojas', async () => {
            const { body } = await t.as('supervisorA').get('/stores').expect(200);
            expect(ids(body).sort()).toEqual([t.stores.A1, t.stores.A2].sort());
            await t.as('supervisorB').put(`/stores/${t.stores.A1}`, { name: 'Invadida' }).expect(404);
        });
    });
});
