import { Withdrawal } from '@/modules/withdrawals/entities/withdrawal.entity';
import { TestApp } from '../helpers/test-app';

describe('Retiradas e estoque', () => {
    let t: TestApp;

    beforeAll(async () => {
        t = await TestApp.start();
    });

    afterAll(() => t?.stop());

    const payload = (batchId: string, withdrawnQuantity: number) => ({
        batchId,
        withdrawnQuantity,
        withdrawnDate: '2026-01-15',
        reason: 'Vencido',
    });

    const returned = (returnedQuantity: number) => ({
        returnedQuantity,
        returnedDate: '2026-01-16',
    });

    it('baixa o estoque ao retirar e repõe ao devolver', async () => {
        const batch = await t.createBatch('managerA1', { quantity: 50 });
        const client = t.as('managerA1');

        const { body } = await client.post('/withdrawals', payload(batch.id, 20)).expect(201);
        expect(await t.stockOf(batch.id)).toBe(30);

        await client.patch(`/withdrawals/${body.data.id}/return`, returned(15)).expect(200);
        expect(await t.stockOf(batch.id)).toBe(45);
    });

    it('não devolve duas vezes nem mais do que saiu', async () => {
        const batch = await t.createBatch('managerA1', { quantity: 50 });
        const client = t.as('managerA1');
        const { body } = await client.post('/withdrawals', payload(batch.id, 10)).expect(201);

        await client.patch(`/withdrawals/${body.data.id}/return`, returned(11)).expect(400);
        await client.patch(`/withdrawals/${body.data.id}/return`, returned(10)).expect(200);
        await client.patch(`/withdrawals/${body.data.id}/return`, returned(10)).expect(400);
        expect(await t.stockOf(batch.id)).toBe(50);
    });

    it('recusa retirar mais do que existe', async () => {
        const batch = await t.createBatch('managerA1', { quantity: 5 });
        await t.as('managerA1').post('/withdrawals', payload(batch.id, 6)).expect(400);
        expect(await t.stockOf(batch.id)).toBe(5);
    });

    it('duas retiradas ao mesmo tempo não vendem o mesmo estoque', async () => {
        const batch = await t.createBatch('managerA1', { quantity: 10 });
        const client = t.as('managerA1');

        const responses = await Promise.all(
            Array.from({ length: 5 }, () => client.post('/withdrawals', payload(batch.id, 6))),
        );

        expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
        expect(responses.filter((r) => r.status === 400)).toHaveLength(4);
        expect(await t.stockOf(batch.id)).toBe(4);
    });

    it('espera quem já está mexendo no lote e confere a quantidade nova', async () => {
        const batch = await t.createBatch('managerA1', { quantity: 10 });
        const other = t.db.createQueryRunner();
        await other.connect();
        await other.startTransaction();

        try {
            // Outra pessoa já baixou 6 unidades, mas ainda não confirmou.
            await other.query('UPDATE batches SET quantity = 4 WHERE id = $1', [batch.id]);

            const pending = t.as('managerA1').post('/withdrawals', payload(batch.id, 6)).then((r) => r);
            await waitUntilBlocked(other.query.bind(other));
            await other.commitTransaction();

            // Sem a trava, a leitura antiga (10) deixaria esta retirada passar.
            expect((await pending).status).toBe(400);
            expect(await t.stockOf(batch.id)).toBe(4);
        } finally {
            if (other.isTransactionActive) await other.rollbackTransaction();
            await other.release();
        }
    });

    it('se a retirada falhar ao salvar, o estoque volta', async () => {
        const batch = await t.createBatch('managerA1', { quantity: 10 });

        // "reason" passa do limite da coluna, então o INSERT da retirada falha
        // depois de o estoque já ter sido baixado na mesma transação.
        await t.as('managerA1')
            .post('/withdrawals', { ...payload(batch.id, 3), reason: 'x'.repeat(60) })
            .expect(500);

        expect(await t.stockOf(batch.id)).toBe(10);
        expect(await t.db.getRepository(Withdrawal).countBy({ batchId: batch.id })).toBe(0);
    });

    it('supervisor retira de qualquer loja da empresa, e a retirada fica na loja do lote', async () => {
        const batch = await t.createBatch('managerA2', { quantity: 10 });
        const { body } = await t.as('supervisorA').post('/withdrawals', payload(batch.id, 1)).expect(201);
        expect(body.data.storeId).toBe(t.stores.A2);
    });

    it('registra quem fez pelo login, e não pelo que vier no corpo', async () => {
        const batch = await t.createBatch('managerA1');
        const client = t.as('managerA1');
        const { body } = await client.post('/withdrawals', { ...payload(batch.id, 2), withdrawnBy: 'Outra pessoa' }).expect(201);
        expect(body.data.withdrawnBy).toBe('managerA1');

        const back = await t.as('supervisorA').patch(`/withdrawals/${body.data.id}/return`, returned(2)).expect(200);
        expect(back.body.data.returnedBy).toBe('supervisorA');

        const list = await client.get('/batches?limit=100').expect(200);
        const listed = list.body.data.find((item: any) => item.id === batch.id);
        expect(listed.lastReturnDate).toBe('2026-01-16');
    });

    it('calcula a perda só do que foi descartado', async () => {
        const batch = await t.createBatch('managerB1', { quantity: 10 });
        const client = t.as('managerB1');
        const discarded = await client.post('/withdrawals', payload(batch.id, 4)).expect(201);
        await client.post('/withdrawals', payload(batch.id, 2)).expect(201);
        await client.patch(`/withdrawals/${discarded.body.data.id}/discard`).expect(200);

        const { body } = await client.get('/withdrawals/stats').expect(200);
        expect(body.data.estimatedLoss).toBeCloseTo(4 * 6);
    });

    it('não exclui lote que já tem retirada', async () => {
        const batch = await t.createBatch('managerA1');
        await t.as('managerA1').post('/withdrawals', payload(batch.id, 1)).expect(201);
        await t.as('managerA1').delete(`/batches/${batch.id}`).expect(409);
    });
});

/** Espera até alguma consulta deste banco estar parada em uma trava. */
async function waitUntilBlocked(query: (sql: string) => Promise<any[]>): Promise<void> {
    for (let attempt = 0; attempt < 100; attempt++) {
        const blocked = await query(
            "SELECT 1 FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'",
        );
        if (blocked.length > 0) return;
        await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error('A retirada não esperou a trava do lote');
}
