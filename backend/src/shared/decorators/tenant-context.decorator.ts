/**
 * Tenant Context Decorator
 * 
 * Shared - Decorator para extrair TenantContext do request.
 * Syntactic sugar para evitar @Request() req e req.tenantContext.
 */

import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { TenantContext } from '../../application/auth/value-objects/tenant-context.vo';

export const GetTenantContext = createParamDecorator(
    (_data: unknown, ctx: ExecutionContext): TenantContext => {
        const request = ctx.switchToHttp().getRequest();
        return request.tenantContext;
    },
);
