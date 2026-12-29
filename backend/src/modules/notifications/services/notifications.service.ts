import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from '../entities/notification.entity';

@Injectable()
export class NotificationsService {
    constructor(
        @InjectRepository(Notification)
        private notificationRepository: Repository<Notification>,
    ) { }

    async getUnread(tenantId: string, userId: string) {
        return this.notificationRepository.find({
            where: {
                tenantId,
                userId,
                isRead: false,
            },
            order: {
                createdAt: 'DESC',
            },
        });
    }

    async markAsRead(tenantId: string, userId: string, id: string) {
        const notification = await this.notificationRepository.findOne({
            where: { id, tenantId, userId },
        });

        if (!notification) {
            throw new NotFoundException('Notificação não encontrada');
        }

        notification.isRead = true;
        return this.notificationRepository.save(notification);
    }

    async markAllAsRead(tenantId: string, userId: string) {
        // Update many
        await this.notificationRepository.update(
            { tenantId, userId, isRead: false },
            { isRead: true }
        );
        return { success: true };
    }
}
