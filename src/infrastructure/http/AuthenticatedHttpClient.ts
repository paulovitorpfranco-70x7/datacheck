/**
 * AuthenticatedHttpClient
 *
 * Decorator para HttpClient que adiciona token de autenticação.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Infrastructure Layer
 * ═══════════════════════════════════════════════════════════════
 *
 * Responsabilidades:
 * - Adicionar header Authorization quando token disponível
 * - Delegar requisição para o HttpClient base
 *
 * NÃO contém:
 * - Lógica de negócio
 * - Gerenciamento de sessão
 * - Refresh token
 */

import type { HttpClient, HttpRequest, HttpResponse } from './HttpClient';

/**
 * HttpClient decorator that adds Bearer token authentication.
 */
export class AuthenticatedHttpClient implements HttpClient {
    constructor(
        private readonly base: HttpClient,
        private readonly getToken: () => string | null
    ) { }

    async request<TResponse = unknown, TBody = unknown>(
        request: HttpRequest<TBody>
    ): Promise<HttpResponse<TResponse>> {
        const token = this.getToken();

        const headers: Record<string, string> = {
            ...request.headers,
        };

        if (token && !headers['Authorization']) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        return this.base.request<TResponse, TBody>({
            ...request,
            headers,
        });
    }
}
