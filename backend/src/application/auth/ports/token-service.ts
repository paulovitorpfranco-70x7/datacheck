/**
 * Token Service Interface (Port)
 * 
 * Application Layer - Define o contrato para geração/validação de tokens.
 * Implementação (JWT, etc) fica na Infrastructure Layer.
 */

import { UserRole } from '../../../core/auth/value-objects/user-role.vo';

export interface TokenPayload {
    sub: string;                // User ID
    role: UserRole;             // User Role
    tenantId: string | null;    // Tenant ID (null para system_admin)
    storeId: string | null;     // Store ID (null para system_admin e supervisor)
}

export interface ITokenService {
    sign(payload: TokenPayload): string;
    verify(token: string): TokenPayload | null;
}

export const TOKEN_SERVICE = Symbol('ITokenService');
