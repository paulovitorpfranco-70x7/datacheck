/**
 * Invalid User Scope Error
 * 
 * Domain Layer - Erro semântico para combinações inválidas de role/tenant/store.
 * Lançado quando invariantes do User são violadas.
 * ZERO dependências externas.
 */

export class InvalidUserScopeError extends Error {
    constructor(role: string, tenantId: string | null, storeId: string | null) {
        const message = InvalidUserScopeError.buildMessage(role, tenantId, storeId);
        super(message);
        this.name = 'InvalidUserScopeError';
    }

    private static buildMessage(
        role: string,
        tenantId: string | null,
        storeId: string | null,
    ): string {
        const scope = `role=${role}, tenantId=${tenantId ?? 'null'}, storeId=${storeId ?? 'null'}`;

        if (role === 'system_admin') {
            return `Invalid scope for system_admin: must have tenantId=null and storeId=null. Got: ${scope}`;
        }

        if (role === 'supervisor') {
            if (tenantId === null) {
                return `Invalid scope for supervisor: must have tenantId. Got: ${scope}`;
            }
            if (storeId !== null) {
                return `Invalid scope for supervisor: must have storeId=null. Got: ${scope}`;
            }
        }

        if (role === 'store_manager' || role === 'employee') {
            if (tenantId === null || storeId === null) {
                return `Invalid scope for ${role}: must have both tenantId and storeId. Got: ${scope}`;
            }
        }

        return `Invalid user scope: ${scope}`;
    }
}
