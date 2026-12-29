import { UserRole } from '@/core/auth/value-objects/user-role.vo';
import { PASSWORD, TestApp } from '../helpers/test-app';

describe('Hierarquia no cadastro de usuários', () => {
    let t: TestApp;

    beforeAll(async () => {
        t = await TestApp.start();
    });

    afterAll(() => t?.stop());

    const NEW_PASSWORD = 'OutraSenha@2';

    const canLogin = async (matricula: string, password: string): Promise<boolean> => {
        const user = await t.db.query('SELECT "passwordHash" FROM users WHERE matricula = $1', [matricula]);
        const bcrypt = await import('bcrypt');
        return bcrypt.compare(password, user[0].passwordHash);
    };

    it.each([
        ['o supervisor', 'supervisorA'],
        ['o gerente de outra loja', 'managerA2'],
        ['o colaborador de outra loja', 'employeeA2'],
    ] as const)('gerente não troca a senha de %s', async (_label, target) => {
        await t.as('managerA1').patch(`/users/${t.users[target]}`, { newPassword: NEW_PASSWORD }).expect(403);
        expect(await canLogin(t.matriculaOf(target), PASSWORD)).toBe(true);
    });

    it('gerente recebe 404 para usuário de outra empresa', async () => {
        await t.as('managerA1').patch(`/users/${t.users.managerB1}`, { newPassword: NEW_PASSWORD }).expect(404);
    });

    it('gerente não desativa o supervisor', async () => {
        await t.as('managerA1').patch(`/users/${t.users.supervisorA}`, { active: false }).expect(403);
    });

    it('gerente não promove colaborador nem a si mesmo', async () => {
        await t.as('managerA1').patch(`/users/${t.users.employeeA1}`, { role: UserRole.SUPERVISOR }).expect(403);
        await t.as('managerA1').patch(`/users/${t.users.managerA1}`, { role: UserRole.SUPERVISOR }).expect(403);
    });

    it('gerente não cria supervisor, nem colaborador em outra loja', async () => {
        const base = { name: 'Pessoa Nova', matricula: 'N-1', password: NEW_PASSWORD };
        await t.as('managerA1').post('/users', { ...base, role: UserRole.SUPERVISOR }).expect(403);
        await t.as('managerA1').post('/users', { ...base, role: UserRole.EMPLOYEE, storeId: t.stores.A2 }).expect(403);
    });

    it('gerente cadastra e edita colaborador da própria loja', async () => {
        const { body } = await t.as('managerA1')
            .post('/users', { name: 'Pessoa Nova', matricula: 'N-2', password: NEW_PASSWORD, role: UserRole.EMPLOYEE })
            .expect(201);
        expect(body.data.storeId).toBe(t.stores.A1);
        expect(body.data).not.toHaveProperty('passwordHash');

        await t.as('managerA1').patch(`/users/${body.data.id}`, { name: 'Nome Corrigido' }).expect(200);
    });

    it('gerente troca a própria senha', async () => {
        await t.as('managerA2').patch(`/users/${t.users.managerA2}`, { newPassword: NEW_PASSWORD }).expect(200);
        expect(await canLogin(t.matriculaOf('managerA2'), NEW_PASSWORD)).toBe(true);
    });

    it('gerente lista só a própria loja; supervisor lista a empresa', async () => {
        const manager = await t.as('managerA1').get('/users').expect(200);
        expect(new Set(manager.body.data.map((u: any) => u.storeId))).toEqual(new Set([t.stores.A1]));

        const supervisor = await t.as('supervisorA').get('/users').expect(200);
        const listed = supervisor.body.data.map((u: any) => u.id);
        expect(listed).toEqual(expect.arrayContaining([t.users.managerA1, t.users.managerA2]));
        expect(listed).not.toContain(t.users.managerB1);
    });

    it('supervisor muda papel e loja dentro da empresa', async () => {
        const url = `/users/${t.users.employeeA2}`;
        await t.as('supervisorA').patch(url, { storeId: t.stores.A1 }).expect(200);
        const { body } = await t.as('supervisorA').patch(url, { role: UserRole.SUPERVISOR }).expect(200);
        expect(body.data.storeId).toBeNull();
    });

    it('só supervisor exclui usuários, e nunca a si mesmo', async () => {
        await t.as('managerA1').delete(`/users/${t.users.coworkerA1}`).expect(403);
        await t.as('supervisorA').delete(`/users/${t.users.supervisorA}`).expect(403);
        await t.as('supervisorA').delete(`/users/${t.users.coworkerA1}`).expect(200);
    });

    it('colaborador não acessa o cadastro de usuários', async () => {
        await t.as('employeeA1').get('/users').expect(403);
    });

    it('recusa senha curta', async () => {
        await t.as('managerA1').patch(`/users/${t.users.employeeA1}`, { newPassword: '123' }).expect(400);
    });
});
