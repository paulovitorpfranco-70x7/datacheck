/**
 * LoginUseCase
 *
 * Application Layer - Auth module use case for user login.
 * Orchestrates authentication and session persistence.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Application Layer
 * ═══════════════════════════════════════════════════════════════
 *
 * Responsabilidades:
 * - Coordenar login via AuthLoginPort
 * - Persistir sessão via AuthSessionPort
 *
 * NÃO contém:
 * - Lógica de UI
 * - Acesso direto a localStorage/fetch
 * - Regras de negócio complexas
 */

import type { AuthLoginPort, LoginCredentials, LoginResult } from '../ports/AuthLoginPort';
import type { AuthSessionPort } from '../ports/AuthSessionPort';

/**
 * Use case for user login.
 */
export class LoginUseCase {
    constructor(
        private readonly authLoginPort: AuthLoginPort,
        private readonly sessionPort: AuthSessionPort
    ) { }

    /**
     * Executes the login operation.
     *
     * @param credentials - User credentials (cpf + password)
     * @returns Login result with token and user data
     * @throws Error if login fails
     */
    async execute(credentials: LoginCredentials): Promise<LoginResult> {
        // Authenticate via port
        const result = await this.authLoginPort.login(credentials);

        // Persist session
        await this.sessionPort.save({
            token: result.token,
            user: result.user,
        });

        return result;
    }
}
