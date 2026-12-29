import { TestApp } from '../helpers/test-app';

describe('Catálogo de produtos', () => {
    let t: TestApp;

    beforeAll(async () => {
        t = await TestApp.start();
    });

    afterAll(() => t?.stop());

    const product = { ean: '2000000000022', description: 'Paracetamol 750mg 20 comprimidos' };

    it('cada empresa vê e altera só o próprio catálogo', async () => {
        const { body } = await t.as('managerB1').get(`/products/${t.ean}`).expect(200);
        expect(body.product.id).toBe(t.products.B);
        expect(Number(body.product.averageCost)).toBe(6);

        await t.as('managerB1').put(`/products/${t.products.A}`, { description: 'Alterado' }).expect(404);
        await t.as('supervisorB').delete(`/products/${t.products.A}`).expect(404);

        const list = await t.as('managerB1').get('/products').expect(200);
        expect(list.body.data.map((item: any) => item.id)).toEqual([t.products.B]);
    });

    it('colaborador cadastra, mas não altera, remove nem importa', async () => {
        const client = t.as('employeeA1');
        const { body } = await client.post('/products', product).expect(201);
        await client.post('/products', product).expect(409);

        await client.put(`/products/${body.product.id}`, { averageCost: 1 }).expect(403);
        await client.delete(`/products/${body.product.id}`).expect(403);
        await client.post('/products/import-batch', [product]).expect(403);
    });

    it('não registra lote com produto de outra empresa', async () => {
        await t.as('managerB1')
            .post('/batches', { ean: product.ean, quantity: 1, expirationDate: '2030-12-31' })
            .expect(404);
    });

    it('recusa dados inválidos', async () => {
        const client = t.as('managerA1');
        await client.post('/products', { ...product, ean: '12' }).expect(400);
        await client.post('/products', { ...product, ean: '2000000000039', averageCost: -1 }).expect(400);
        await client.post('/products', { ...product, ean: '2000000000039', stockCurve: 'Z' }).expect(400);
    });

    it('filtra por texto e por curva', async () => {
        const search = await t.as('managerA1').get('/products?search=parace').expect(200);
        expect(search.body.data.map((item: any) => item.ean)).toEqual([product.ean]);

        const curve = await t.as('managerA1').get('/products?curve=A').expect(200);
        expect(curve.body.data.map((item: any) => item.ean)).toEqual([t.ean]);
    });

    describe('importação', () => {
        it('cria, atualiza pelo EAN e aponta as linhas com erro', async () => {
            const { body } = await t.as('managerA1').post('/products/import-batch', [
                { 'Código Barras': 2000000000046, 'Descrição': 'Amoxicilina 500mg', 'Custo': '1.018,30', 'Curva': 'b' },
                { EAN: t.ean, 'Descrição': 'Dipirona atualizada', Custo: 5 },
                { 'Descrição': 'Sem código' },
                { EAN: '2000000000053', 'Descrição': 'Custo ruim', Custo: 'abc' },
                {},
            ]).expect(201);

            expect(body).toEqual({
                success: false,
                imported: 2,
                errors: ['Linha 3: EAN ou descrição inválidos', 'Linha 4: custo inválido'],
            });

            const created = await t.as('managerA1').get('/products/2000000000046').expect(200);
            expect(created.body.product).toMatchObject({ averageCost: '1018.30', stockCurve: 'B' });

            const other = await t.as('managerB1').get(`/products/${t.ean}`).expect(200);
            expect(other.body.product.description).not.toBe('Dipirona atualizada');
        });

        it('recusa mais de 200 linhas por chamada', async () => {
            await t.as('managerA1').post('/products/import-batch', Array(201).fill(product)).expect(400);
        });
    });

    it('produto removido continua ocupando o EAN e volta se for importado de novo', async () => {
        const client = t.as('supervisorA');
        const row = { ean: '2000000000060', description: 'Omeprazol 20mg' };
        const { body } = await client.post('/products', row).expect(201);
        await client.delete(`/products/${body.product.id}`).expect(200);

        expect((await client.get(`/products/${row.ean}`)).body.found).toBe(false);
        await client.post('/products', row).expect(409);
        await client.post('/products/import-batch', [row]).expect(201);
        expect((await client.get(`/products/${row.ean}`)).body.found).toBe(true);
    });
});
