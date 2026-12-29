/**
 * Tenant Context Interceptor
 * 
 * Presentation Layer - Interceptor para criar TenantContext a partir do request.user.
 * Anexa o contexto em request.tenantContext para uso nos controllers.
 * NÃO valida permissões nem acessa banco.
 */

import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { TenantContext } from '../../../application/auth/value-objects/tenant-context.vo';

@Injectable()
export class TenantContextInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
        const request = context.switchToHttp().getRequest();

        // Se request.user existe (populado pelo JwtStrategy)
        if (request.user) {
            // Criar TenantContext e anexar ao request
            request.tenantContext = TenantContext.create({
                userId: request.user.userId,
                role: request.user.role,
                tenantId: request.user.tenantId,
                storeId: request.user.storeId,
            });
        }

        return next.handle();
    }
}
