/**
 * LoadSessionUseCase
 *
 * Application Layer - Auth module use case for loading session.
 * Retrieves persisted session from storage.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Application Layer
 * ═══════════════════════════════════════════════════════════════
 *
 * Responsabilidades:
 * - Carregar sessão persistida via AuthSessionPort
 *
 * NÃO contém:
 * - Lógica de UI
 * - Acesso direto a localStorage
 */

import type { AuthSession, AuthSessionPort } from '../ports/AuthSessionPort';

/**
 * Use case for loading persisted session.
 */
export class LoadSessionUseCase {
    constructor(private readonly sessionPort: AuthSessionPort) { }

    /**
     * Executes the session load operation.
     *
     * @returns Persisted session or null if not found
     */
    async execute(): Promise<AuthSession | null> {
        return this.sessionPort.load();
    }
}
