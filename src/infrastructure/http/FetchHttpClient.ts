/**
 * FetchHttpClient
 *
 * Implementação concreta de HttpClient usando a Fetch API nativa.
 *
 * ═══════════════════════════════════════════════════════════════
 * ARQUITETURA: Clean Architecture - Infrastructure Layer
 * ═══════════════════════════════════════════════════════════════
 *
 * Esta classe implementa o contrato HttpClient definido nesta camada.
 * Usa exclusivamente a Fetch API, sem dependências externas.
 *
 * Responsabilidades:
 * - Executar requisições HTTP
 * - Serializar body como JSON
 * - Parsear respostas JSON
 * - Tratar erros HTTP (status não-2xx)
 * - Tratar respostas sem body (204 No Content)
 *
 * NÃO implementa:
 * - retry
 * - interceptors
 * - auth/token
 * - cache
 * - timeout avançado
 */

import type { HttpClient, HttpRequest, HttpResponse } from './HttpClient';

/**
 * Implementação de HttpClient baseada na Fetch API.
 */
export class FetchHttpClient implements HttpClient {
    /**
     * @param baseUrl - URL base do backend (ex: 'http://localhost:3000')
     */
    constructor(private readonly baseUrl: string) { }

    /**
     * Executa uma requisição HTTP.
     *
     * @param request - Configuração da requisição (method, url, headers, body)
     * @returns Promise com a resposta HTTP tipada
     * @throws Error se o status HTTP não for 2xx
     *
     * @example
     * ```typescript
     * const client = new FetchHttpClient('http://localhost:3000');
     *
     * const response = await client.request<User[]>({
     *   method: 'GET',
     *   url: '/users',
     * });
     *
     * console.log(response.data); // User[]
     * ```
     */
    async request<TResponse = unknown, TBody = unknown>(
        request: HttpRequest<TBody>
    ): Promise<HttpResponse<TResponse>> {
        // ═══════════════════════════════════════════════════════════
        // Construir URL completa
        // ═══════════════════════════════════════════════════════════
        const url = `${this.baseUrl}${request.url}`;

        // ═══════════════════════════════════════════════════════════
        // Construir headers
        // ═══════════════════════════════════════════════════════════
        const headers: Record<string, string> = {
            ...request.headers,
        };

        // Adicionar Content-Type se houver body
        if (request.body !== undefined) {
            headers['Content-Type'] = 'application/json';
        }

        // ═══════════════════════════════════════════════════════════
        // Executar fetch
        // ═══════════════════════════════════════════════════════════
        const response = await fetch(url, {
            method: request.method,
            headers,
            body: request.body !== undefined
                ? JSON.stringify(request.body)
                : undefined,
        });


        // ═══════════════════════════════════════════════════════════
        // Tratar erro HTTP (status não-2xx)
        // ═══════════════════════════════════════════════════════════
        if (!response.ok) {
            let errorBody: any;
            try {
                const text = await response.text();
                errorBody = text ? JSON.parse(text) : undefined;
            } catch {
                // Se falhar o parse, mantermos undefined
            }

            const error = new Error(
                `HTTP ${response.status}: ${response.statusText}`
            );
            // @ts-ignore - Anexando dados extras ao erro
            error.statusCode = response.status;
            // @ts-ignore
            error.body = errorBody;

            throw error;
        }

        // ═══════════════════════════════════════════════════════════
        // Parsear resposta JSON (com tratamento para body vazio)
        // ═══════════════════════════════════════════════════════════
        let data: TResponse;

        const contentLength = response.headers.get('Content-Length');
        const hasBody = contentLength !== '0' && response.status !== 204;

        if (hasBody) {
            const text = await response.text();
            data = text ? JSON.parse(text) : (null as TResponse);
        } else {
            data = null as TResponse;
        }

        // ═══════════════════════════════════════════════════════════
        // Retornar HttpResponse conforme contrato
        // ═══════════════════════════════════════════════════════════
        return {
            statusCode: response.status,
            data,
        };
    }
}
