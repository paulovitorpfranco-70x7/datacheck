import { seedDemo } from '@/scripts/seed-demo';
import { TestApp } from '../helpers/test-app';

describe('Dados de demonstração', () => {
    let t: TestApp;

    beforeAll(async () => {
        t = await TestApp.start();
    });

    afterAll(() => t?.stop());

    it('podem ser criados duas vezes e permitem entrar', async () => {
        await seedDemo(t.db);
        await seedDemo(t.db);

        const login = await t.anonymous().post('/auth/login').send({ identifier: '1000', password: 'Demo@1234' }).expect(201);
        const { body } = await t.withToken(login.body.data.token).get('/batches/stats').expect(200);
        expect(body.total).toBe(13);
        expect(body.byStatus.expired).toBeGreaterThan(0);
    });
});
