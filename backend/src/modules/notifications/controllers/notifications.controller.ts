import { Controller, Get, Patch, Post, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { NotificationsService } from '../services/notifications.service';
import { JwtAuthGuard } from '../../../infrastructure/auth/guards/jwt-auth.guard';
import { GetTenantContext } from '../../../shared/decorators/tenant-context.decorator';
import { TenantContext } from '../../../application/auth/value-objects/tenant-context.vo';
import { requireTenant } from '../../../shared/tenant/require-tenant';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
    constructor(private readonly notificationsService: NotificationsService) { }

    @Get()
    async getUnread(@GetTenantContext() context: TenantContext) {
        const { tenantId, userId } = requireTenant(context);
        return this.notificationsService.getUnread(tenantId, userId);
    }

    @Patch(':id/read')
    async markAsRead(
        @GetTenantContext() context: TenantContext,
        @Param('id', ParseUUIDPipe) id: string
    ) {
        const { tenantId, userId } = requireTenant(context);
        return this.notificationsService.markAsRead(tenantId, userId, id);
    }

    @Post('mark-all-read')
    async markAllAsRead(@GetTenantContext() context: TenantContext) {
        const { tenantId, userId } = requireTenant(context);
        return this.notificationsService.markAllAsRead(tenantId, userId);
    }
}
