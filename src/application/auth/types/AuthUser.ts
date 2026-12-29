/**
 * AuthUser
 *
 * Application Layer - Auth module types.
 * Represents the authenticated user data structure.
 */

/**
 * User roles in the system.
 */
export type UserRole = 'employee' | 'store_manager' | 'supervisor' | 'system_admin';

/**
 * Authenticated user data.
 */
export interface AuthUser {
    readonly id: string;
    readonly name: string;
    readonly cpf: string;
    readonly matricula?: string | null;
    readonly role: UserRole;
    readonly roleLabel: string;
    readonly active: boolean;
}
