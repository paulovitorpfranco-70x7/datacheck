/** Resposta não 2xx da API, com o corpo que ela enviou. */
export class HttpError extends Error {
    constructor(
        readonly statusCode: number,
        statusText: string,
        readonly body?: unknown,
    ) {
        super(`HTTP ${statusCode}: ${statusText}`);
        this.name = 'HttpError';
    }
}

/**
 * Texto do erro para quem usa. A API manda `message` como texto ou, quando a
 * validação reprova vários campos, como lista: nesse caso vale o primeiro.
 */
export function errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpError) {
        const message = (error.body as { message?: unknown } | undefined)?.message;
        const first = Array.isArray(message) ? message[0] : message;
        return typeof first === 'string' && first ? first : fallback;
    }
    return fallback;
}
