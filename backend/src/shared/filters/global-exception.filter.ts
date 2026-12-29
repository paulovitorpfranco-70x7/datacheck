/**
 * Global Exception Filter
 * 
 * SEC-004: Filtro global para tratamento de exceções.
 * Centraliza tratamento de erros e garante que nenhum detalhe sensível vaze para o cliente.
 */

import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import * as Sentry from '@sentry/node';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(GlobalExceptionFilter.name);

    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        // Determinar status code e message
        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message = 'Internal server error';

        if (exception instanceof HttpException) {
            status = exception.getStatus();
            const exceptionResponse = exception.getResponse();
            message = typeof exceptionResponse === 'string'
                ? exceptionResponse
                : (exceptionResponse as any).message || message;
        }

        // Log detalhado para erros de Query (TypeORM)
        if (exception && (exception as any).constructor.name === 'QueryFailedError') {
            const dbError = exception as any;
            this.logger.error(
                `🔥 DB ERROR: ${dbError.message} | Code: ${dbError.code} | Detail: ${dbError.detail}`,
                dbError.query
            );
        }

        // Log interno (com stack trace para debugging)
        if (status >= 500) {
            this.logger.error(
                `${request.method} ${request.url} - ${status}`,
                exception instanceof Error ? exception.stack : exception
            );

            // OBS-001: Reportar erros 5xx ao Sentry
            if (exception instanceof Error) {
                Sentry.captureException(exception, {
                    contexts: {
                        http: {
                            method: request.method,
                            url: request.url,
                            status_code: status,
                        },
                    },
                });
            }
        } else {
            this.logger.warn(
                `${request.method} ${request.url} - ${status}: ${message}`
            );
            // OBS-001: NÃO reportar erros 4xx ao Sentry
        }

        // Resposta sanitizada ao cliente
        // SEC-004: Nunca vazar stack trace ou detalhes internos para erros 5xx
        const errorResponse = {
            statusCode: status,
            message: status >= 500 ? 'Internal server error' : message,
            timestamp: new Date().toISOString(),
            path: request.url,
        };

        response.status(status).json(errorResponse);
    }
}
