import { PASSWORD, TestApp } from '../helpers/test-app';

describe('Login e sessão', () => {
    let t: TestApp;

    // Cada teste recria a API: o limite de tentativas de login é por instância.
    beforeEach(async () => {
        t = await TestApp.start();
    });

    afterEach(() => t?.stop());

    const login = (password = PASSWORD) =>
        t.anonymous().post('/auth/login').send({ identifier: t.matriculaOf('managerA1'), password });

    it('entra com a matrícula e não devolve a senha', async () => {
        const { body } = await login().expect(201);
        expect(body.data.user.id).toBe(t.users.managerA1);
        expect(JSON.stringify(body)).not.toContain('passwordHash');

        const me = await t.withToken(body.data.token).get('/auth/me').expect(200);
        expect(me.body.data.id).toBe(t.users.managerA1);
    });

    it('recusa senha errada e usuário inexistente com a mesma mensagem', async () => {
        const wrong = await login('errada').expect(401);
        const missing = await t.anonymous().post('/auth/login').send({ identifier: 'nao-existe', password: 'x' }).expect(401);
        expect(wrong.body.message).toBe(missing.body.message);
    });

    it('bloqueia a sexta tentativa de login no mesmo minuto', async () => {
        for (let i = 0; i < 5; i++) {
            await login('errada').expect(401);
        }
        await login().expect(429);
    });

    it('troca o refresh token a cada uso e derruba a sessão se um antigo reaparecer', async () => {
        const { body } = await login().expect(201);
        const refresh = (refreshToken: string) => t.anonymous().post('/auth/refresh').send({ refreshToken });

        const second = await refresh(body.data.refreshToken).expect(201);
        await refresh(body.data.refreshToken).expect(401);
        await refresh(second.body.data.refreshToken).expect(401);
    });

    it('usuário desativado não entra nem renova a sessão', async () => {
        const { body } = await login().expect(201);
        await t.as('supervisorA').patch(`/users/${t.users.managerA1}`, { active: false }).expect(200);

        await login().expect(401);
        await t.anonymous().post('/auth/refresh').send({ refreshToken: body.data.refreshToken }).expect(401);
    });

    it('rotas protegidas pedem token; /health não', async () => {
        for (const url of ['/batches', '/withdrawals', '/users', '/stores', '/products', '/auth/me']) {
            const { body } = await t.anonymous().get(url).expect(401);
            expect(body).not.toHaveProperty('stack');
        }
        await t.anonymous().get('/health').expect(200);
    });
});
