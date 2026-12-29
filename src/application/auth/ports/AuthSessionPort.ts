/**
 * AuthSessionPort
 *
 * Application Layer - Auth module port for session management.
 * Defines the contract for session persistence infrastructure.
 */

import type { AuthUser } from '../types/AuthUser';

/**
 * Authenticated session data.
 */
export interface AuthSession {
    readonly token: string;
    readonly user: AuthUser;
}

/**
 * Port for session persistence operations.
 * Implemented by Infrastructure Layer (e.g., localStorage adapter).
 */
export interface AuthSessionPort {
    load(): Promise<AuthSession | null>;
    save(session: AuthSession): Promise<void>;
    clear(): Promise<void>;
}
