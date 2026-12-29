import { ForbiddenException } from '@nestjs/common';
import { TenantContext } from '../../application/auth/value-objects/tenant-context.vo';

export interface TenantScope {
    tenantId: string;
    /** null para supervisor, que enxerga todas as lojas da empresa */
    storeId: string | null;
    userId: string;
    role: string;
}

/**
 * Exige uma empresa (tenant) no contexto da requisição.
 *
 * Não existe empresa padrão: um login sem empresa é recusado com 403.
 */
export function requireTenant(context: TenantContext | undefined): TenantScope {
    if (!context?.tenantId) {
        throw new ForbiddenException('Acesso negado: tenantId é obrigatório e não foi encontrado no token');
    }

    return {
        tenantId: context.tenantId,
        storeId: context.storeId ?? null,
        userId: context.userId,
        role: context.role,
    };
}

/**
 * Exige também uma loja. Usado onde o registro precisa pertencer a uma loja.
 */
export function requireStore(context: TenantContext | undefined): TenantScope & { storeId: string } {
    const scope = requireTenant(context);

    if (!scope.storeId) {
        throw new ForbiddenException('Seu usuário não está vinculado a uma loja. Este cadastro é feito por alguém da loja.');
    }

    return { ...scope, storeId: scope.storeId };
}
