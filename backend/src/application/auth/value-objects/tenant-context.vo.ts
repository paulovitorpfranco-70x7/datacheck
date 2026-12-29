/**
 * Tenant Context Value Object
 * 
 * Application Layer - Representa o contexto de execução de uma requisição.
 * Contém informações sobre quem está fazendo a ação e em qual escopo.
 * ZERO dependências de HTTP, JWT ou NestJS.
 */

import { UserRole } from '../../../core/auth/value-objects/user-role.vo';

export interface TenantContextProps {
    userId: string;
    role: UserRole;
    tenantId: string | null;
    storeId: string | null;
}

export class TenantContext {
    public readonly userId: string;
    public readonly role: UserRole;
    public readonly tenantId: string | null;
    public readonly storeId: string | null;

    private constructor(props: TenantContextProps) {
        this.userId = props.userId;
        this.role = props.role;
        this.tenantId = props.tenantId;
        this.storeId = props.storeId;
    }

    /**
     * Factory method para criar TenantContext.
     */
    static create(props: TenantContextProps): TenantContext {
        return new TenantContext(props);
    }

    /**
     * Verifica se é system admin (suporte global).
     */
    isSystemAdmin(): boolean {
        return this.role === UserRole.SYSTEM_ADMIN;
    }

    /**
     * Verifica se é supervisor (acesso a todas as lojas do tenant).
     */
    isSupervisor(): boolean {
        return this.role === UserRole.SUPERVISOR;
    }

    /**
     * Verifica se pode acessar um tenant específico.
     */
    canAccessTenant(tenantId: string): boolean {
        // System admin pode acessar qualquer tenant
        if (this.isSystemAdmin()) {
            return true;
        }

        // Outros usuários só acessam seu próprio tenant
        return this.tenantId === tenantId;
    }

    /**
     * Verifica se pode acessar uma loja específica.
     */
    canAccessStore(storeId: string): boolean {
        // System admin pode acessar qualquer loja
        if (this.isSystemAdmin()) {
            return true;
        }

        // Supervisor pode acessar qualquer loja do seu tenant
        if (this.isSupervisor()) {
            return true; // validação de tenant feita em camada superior
        }

        // Store manager e employee só acessam sua própria loja
        return this.storeId === storeId;
    }
}
