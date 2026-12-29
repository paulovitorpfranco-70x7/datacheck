/**
 * User Role Value Object
 * 
 * Define os perfis de usuário do sistema SaaS.
 * Domain Layer - Zero dependências externas.
 */
export enum UserRole {
    SYSTEM_ADMIN = 'system_admin',
    SUPERVISOR = 'supervisor',
    STORE_MANAGER = 'store_manager',
    EMPLOYEE = 'employee',
}

export const UserRoleLabels: Record<UserRole, string> = {
    [UserRole.SYSTEM_ADMIN]: 'Administrador do Sistema',
    [UserRole.SUPERVISOR]: 'Supervisor',
    [UserRole.STORE_MANAGER]: 'Gerente de Loja',
    [UserRole.EMPLOYEE]: 'Colaborador',
};
