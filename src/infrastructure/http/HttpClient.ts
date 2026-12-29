/**
 * HttpClient
 *
 * Contrato base para comunicação HTTP na camada de infraestrutura.
 *
 * Este cliente é intencionalmente abstrato:
 * - não conhece domínio
 * - não conhece casos de uso
 * - não depende de bibliotecas externas
 *
 * Implementações concretas serão fornecidas futuramente
 * e injetadas via composition root.
 */

/**
 * Métodos HTTP suportados.
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Estrutura genérica de uma requisição HTTP.
 */
export interface HttpRequest<TBody = unknown> {
    url: string;
    method: HttpMethod;
    body?: TBody;
    headers?: Record<string, string>;
}

/**
 * Estrutura genérica de uma resposta HTTP.
 */
export interface HttpResponse<TData = unknown> {
    statusCode: number;
    data: TData;
}

/**
 * Contrato do cliente HTTP da infraestrutura.
 */
export interface HttpClient {
    request<TResponse = unknown, TBody = unknown>(
        request: HttpRequest<TBody>
    ): Promise<HttpResponse<TResponse>>;
}
