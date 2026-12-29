/**
 * LogoutUseCase
 *
 * Application Layer - Auth module use case for user logout.
 * Clears persisted session from storage.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Application Layer
 * ═══════════════════════════════════════════════════════════════
 *
 * Responsabilidades:
 * - Limpar sessão persistida via AuthSessionPort
 *
 * NÃO contém:
 * - Lógica de UI
 * - Acesso direto a localStorage
 */

import type { AuthSessionPort } from '../ports/AuthSessionPort';

/**
 * Use case for user logout.
 */
export class LogoutUseCase {
    constructor(private readonly sessionPort: AuthSessionPort) { }

    /**
     * Executes the logout operation.
     * Clears all session data from storage.
     */
    async execute(): Promise<void> {
        await this.sessionPort.clear();
    }
}
