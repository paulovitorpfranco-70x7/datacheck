import { describe, expect, it } from 'vitest';
import { DemoHttpClient } from './DemoHttpClient';

const headers = { Authorization: 'Bearer demo:rui' };

describe('DemoHttpClient', () => {
    it('retira e devolve um lote, com a quantidade acompanhando', async () => {
        const client = new DemoHttpClient();
        const quantity = async () => {
            const { data } = await client.request<{ data: { id: string; quantity: number }[] }>({ method: 'GET', url: '/batches?limit=100', headers });
            return data.data.find(({ id }) => id === 'lote-3')?.quantity;
        };
        expect(await quantity()).toBe(45);

        await client.request({ method: 'POST', url: '/withdrawals', headers, body: { batchId: 'lote-3', withdrawnQuantity: 5, withdrawnDate: '2030-01-01', reason: 'other' } });
        expect(await quantity()).toBe(40);

        const { data } = await client.request<{ data: { id: string; withdrawnBy: string }[] }>({ method: 'GET', url: '/withdrawals', headers });
        expect(data.data[0].withdrawnBy).toBe('Rui Gerente');

        await client.request({ method: 'PATCH', url: `/withdrawals/${data.data[0].id}/return`, headers, body: { returnedQuantity: 5, returnedDate: '2030-01-02' } });
        expect(await quantity()).toBe(45);
    });

    it('recusa quem não entrou e retirada maior que o estoque', async () => {
        const client = new DemoHttpClient();
        await expect(client.request({ method: 'GET', url: '/batches' })).rejects.toMatchObject({ statusCode: 401 });
        await expect(client.request({ method: 'POST', url: '/withdrawals', headers, body: { batchId: 'lote-3', withdrawnQuantity: 46 } }))
            .rejects.toMatchObject({ body: { message: 'Quantidade insuficiente. Disponível: 45' } });
    });
});
