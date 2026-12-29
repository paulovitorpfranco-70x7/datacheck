/**
 * AuthLoginPort
 *
 * Application Layer - Auth module port for login operations.
 * Defines the contract for authentication infrastructure.
 */

import type { AuthUser } from '../types/AuthUser';

/**
 * Credentials required for login.
 */
export interface LoginCredentials {
    readonly identifier: string;
    readonly password: string;
}

/**
 * Result of a successful login operation.
 */
export interface LoginResult {
    readonly token: string;
    readonly user: AuthUser;
}

/**
 * Port for login operations.
 * Implemented by Infrastructure Layer.
 */
export interface AuthLoginPort {
    login(credentials: LoginCredentials): Promise<LoginResult>;
}
