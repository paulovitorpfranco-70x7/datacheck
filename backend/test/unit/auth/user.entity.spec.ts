import { User } from '@/core/auth/entities/user.entity';
import { InvalidUserScopeError } from '@/core/auth/errors/invalid-user-scope.error';
import { UserRole } from '@/core/auth/value-objects/user-role.vo';

const { SYSTEM_ADMIN, SUPERVISOR, STORE_MANAGER, EMPLOYEE } = UserRole;

function user(role: UserRole, tenantId: string | null = 'empresa', storeId: string | null = 'loja-1'): User {
    return User.create({ id: `${role}-${storeId}`, name: 'Teste', passwordHash: 'x', role, tenantId, storeId });
}

const admin = user(SYSTEM_ADMIN, null, null);
const supervisor = user(SUPERVISOR, 'empresa', null);
const manager = user(STORE_MANAGER);
const employee = user(EMPLOYEE);

describe('User', () => {
    it.each([
        ['administrador', admin, [SYSTEM_ADMIN, SUPERVISOR, STORE_MANAGER, EMPLOYEE]],
        ['supervisor', supervisor, [SUPERVISOR, STORE_MANAGER, EMPLOYEE]],
        ['gerente', manager, [EMPLOYEE]],
        ['colaborador', employee, []],
    ])('%s só concede os papéis permitidos', (_label, actor, allowed) => {
        const granted = Object.values(UserRole).filter((role) => actor.canAssignRole(role));
        expect(granted.sort()).toEqual([...allowed].sort());
    });

    it('gerente cuida só de colaboradores da própria loja', () => {
        expect(manager.canManageUser(employee)).toBe(true);
        expect(manager.canManageUser(user(EMPLOYEE, 'empresa', 'loja-2'))).toBe(false);
        expect(manager.canManageUser(user(STORE_MANAGER, 'empresa', 'loja-1'))).toBe(false);
        expect(manager.canManageUser(supervisor)).toBe(false);
    });

    it('supervisor cuida da empresa inteira, e de nenhuma outra', () => {
        expect(supervisor.canManageUser(user(STORE_MANAGER, 'empresa', 'loja-2'))).toBe(true);
        expect(supervisor.canManageUser(user(EMPLOYEE, 'outra', 'loja-9'))).toBe(false);
        expect(supervisor.canManageUser(admin)).toBe(false);
    });

    it('recusa combinações de papel, empresa e loja que não existem', () => {
        expect(() => user(SUPERVISOR, 'empresa', 'loja-1')).toThrow(InvalidUserScopeError);
        expect(() => user(STORE_MANAGER, 'empresa', null)).toThrow(InvalidUserScopeError);
        expect(() => user(EMPLOYEE, null, 'loja-1')).toThrow(InvalidUserScopeError);
    });
});
