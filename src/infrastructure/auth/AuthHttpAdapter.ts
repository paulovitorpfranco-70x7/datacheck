/**
 * AuthHttpAdapter
 *
 * Infrastructure Layer - HTTP adapter for authentication operations.
 * Implements AuthLoginPort using the HttpClient abstraction.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Infrastructure Layer
 * ═══════════════════════════════════════════════════════════════
 *
 * Responsabilidades:
 * - Traduzir chamadas de login em requisições HTTP
 * - Mapear respostas HTTP para os contratos esperados
 *
 * NÃO contém:
 * - Lógica de negócio
 * - Acesso direto a fetch
 * - Gerenciamento de sessão/localStorage
 * - Refresh token
 */

import type { HttpClient } from '../http/HttpClient';
import type {
    AuthLoginPort,
    LoginCredentials,
    LoginResult,
} from '../../application/auth/ports/AuthLoginPort';

/**
 * HTTP adapter for authentication operations.
 */
export class AuthHttpAdapter implements AuthLoginPort {
    constructor(
        private readonly httpClient: HttpClient,
        private readonly baseUrl: string
    ) { }

    /**
     * Authenticates user via HTTP.
     *
     * @param credentials - User credentials (cpf + password)
     * @returns Login result with token and user data
     * @throws Error if authentication fails
     */
    async login(credentials: LoginCredentials): Promise<LoginResult> {
        const response = await this.httpClient.request<{ success: boolean; message: string; data: LoginResult }, LoginCredentials>({
            method: 'POST',
            url: '/auth/login',
            body: credentials,
        });

        return {
            token: response.data.data.token,
            user: response.data.data.user,
        };
    }
}
