import { inDays, TestApp } from '../helpers/test-app';

describe('Lotes', () => {
    let t: TestApp;

    beforeAll(async () => {
        t = await TestApp.start();
    });

    afterAll(() => t?.stop());

    it('cadastra um lote pelo EAN', async () => {
        const { body } = await t.as('employeeA1').post('/batches', {
            ean: t.ean,
            quantity: 12,
            expirationDate: '2030-12-31',
            batchNumber: 'L-1',
        }).expect(201);

        expect(body.data).toMatchObject({ quantity: 12, batchNumber: 'L-1' });
        expect(body.data.product.ean).toBe(t.ean);
    });

    it('guarda a validade no dia informado, em qualquer fuso do servidor', async () => {
        const client = t.as('employeeA2');
        for (const expirationDate of ['2030-12-31', '2030-12-31T03:00:00.000Z']) {
            const { body } = await client.post('/batches', { ean: t.ean, quantity: 1, expirationDate }).expect(201);
            const saved = await client.get(`/batches/${body.data.id}`).expect(200);
            expect(saved.body.data.expirationDate).toBe('2030-12-31');
        }
    });

    it('recusa EAN desconhecido e dados inválidos', async () => {
        const client = t.as('employeeA1');
        await client.post('/batches', { ean: '000', quantity: 1, expirationDate: '2030-12-31' }).expect(404);
        await client.post('/batches', { ean: t.ean, quantity: -1, expirationDate: '2030-12-31' }).expect(400);
        await client.post('/batches', { ean: t.ean, quantity: 1, expirationDate: 'amanhã' }).expect(400);
        await client.get('/batches/nao-e-um-id').expect(400);
    });

    it('filtra por faixa de validade e pagina', async () => {
        await t.createBatch('managerB1', { expirationDate: inDays(-10) });
        await t.createBatch('managerB1', { expirationDate: inDays(10) });
        await t.createBatch('managerB1', { expirationDate: inDays(60) });
        await t.createBatch('managerB1', { expirationDate: inDays(200) });
        const client = t.as('managerB1');

        for (const status of ['expired', 'danger', 'warning', 'safe']) {
            const { body } = await client.get(`/batches?status=${status}`).expect(200);
            expect(body.data.map((batch: any) => batch.status)).toEqual([status]);
        }

        const { body: stats } = await client.get('/batches/stats').expect(200);
        // Em risco: vencido, até 30 dias e até 90 dias. O lote de 200 dias fica fora.
        const { body: risky } = await client.get('/batches').expect(200);
        const expected = risky.data
            .filter((batch: any) => batch.status !== 'safe')
            .reduce((sum: number, batch: any) => sum + batch.quantity * batch.product.averageCost, 0);
        expect(expected).toBeGreaterThan(0);
        expect(stats).toEqual({ total: 4, valueAtRisk: expected, byStatus: { expired: 1, danger: 1, warning: 1, safe: 1 } });

        const { body: page } = await client.get('/batches?limit=3&page=2').expect(200);
        expect(page.data).toHaveLength(1);
        expect(page.meta).toEqual({ total: 4, page: 2, limit: 3, totalPages: 2 });

        const { body: urgent } = await client.get('/batches/urgent').expect(200);
        expect(urgent.total).toBe(2);
    });

    it('os painéis respondem com dados', async () => {
        const client = t.as('managerB1');
        const curve = await client.get('/batches/stats-by-curve').expect(200);
        expect(curve.body).toEqual({ total: 4, byCurve: { A: 4, B: 0, C: 0 } });

        const ranking = await client.get('/batches/staff-ranking').expect(200);
        expect(ranking.body.data).toEqual([
            { rank: 1, userId: t.users.managerB1, name: 'managerB1', batchesCreated: 4 },
        ]);

        const trend = await client.get('/batches/trend').expect(200);
        expect(trend.body.data).toHaveLength(1);
    });
});
