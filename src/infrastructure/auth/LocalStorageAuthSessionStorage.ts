/**
 * LocalStorageAuthSessionStorage
 *
 * Infrastructure Layer - localStorage adapter for session persistence.
 * Implements AuthSessionPort.
 */

import type { AuthSessionPort, AuthSession } from '../../application/auth/ports/AuthSessionPort';

export const TOKEN_KEY = 'datacheck_token';
const USER_KEY = 'datacheck_user';

/**
 * localStorage adapter for authentication session persistence.
 */
export class LocalStorageAuthSessionStorage implements AuthSessionPort {
    async load(): Promise<AuthSession | null> {
        const token = localStorage.getItem(TOKEN_KEY);
        const userJson = localStorage.getItem(USER_KEY);

        if (!token || !userJson) {
            return null;
        }

        try {
            return {
                token,
                user: JSON.parse(userJson),
            };
        } catch {
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
            return null;
        }
    }

    async save(session: AuthSession): Promise<void> {
        localStorage.setItem(TOKEN_KEY, session.token);
        localStorage.setItem(USER_KEY, JSON.stringify(session.user));
    }

    async clear(): Promise<void> {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    }
}
