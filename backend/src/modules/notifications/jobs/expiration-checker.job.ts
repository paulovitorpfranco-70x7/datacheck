import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan, LessThan } from 'typeorm';
import { Batch } from '../../products/entities/batch.entity';
import { Notification } from '../entities/notification.entity';
import { UserOrmEntity } from '../../../infrastructure/auth/persistence/user.orm-entity';

@Injectable()
export class ExpirationCheckerJob {
    private readonly logger = new Logger(ExpirationCheckerJob.name);

    constructor(
        @InjectRepository(Batch)
        private batchRepository: Repository<Batch>,
        @InjectRepository(Notification)
        private notificationRepository: Repository<Notification>,
        @InjectRepository(UserOrmEntity)
        private userRepository: Repository<UserOrmEntity>,
    ) { }

    @Cron(CronExpression.EVERY_DAY_AT_8AM)
    async handleDailyCheck() {
        this.logger.log('🕵️ Iniciando verificação diária de vencimentos...');
        try {
            const today = new Date();
            // Check Expired
            await this.checkExpired(today);
            // Check Warning (30d)
            await this.checkExpiringSoon(today, 30);
            // Check Warning (7d)
            await this.checkExpiringSoon(today, 7);

            this.logger.log('✅ Verificação diária concluída.');
        } catch (error) {
            this.logger.error('❌ Erro na verificação:', error);
        }
    }

    private async checkExpired(today: Date) {
        const expiredBatches = await this.batchRepository.find({
            where: { expirationDate: LessThan(today), quantity: MoreThan(0) },
            relations: ['product'],
        });
        if (expiredBatches.length === 0) return;

        const batchesByStore = this.groupByStore(expiredBatches);
        for (const [key, batches] of Object.entries(batchesByStore)) {
            const parts = key.split(':');
            const tenantId = parts[0];
            const storeId = parts[1] || '';
            const sampleBatch = batches[0];

            if (!tenantId || !sampleBatch) continue;

            await this.createNotification(tenantId, storeId, 'expired', `🚨 ${batches.length} lotes VENCIDOS na loja!`, `Produtos vencidos: ${sampleBatch.product.description}...`);
        }
    }

    private async checkExpiringSoon(today: Date, days: number) {
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + days);
        const startOfDay = new Date(targetDate); startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate); endOfDay.setHours(23, 59, 59, 999);

        const batches = await this.batchRepository.find({
            where: { expirationDate: Between(startOfDay, endOfDay), quantity: MoreThan(0) },
            relations: ['product'],
        });
        if (batches.length === 0) return;

        const batchesByStore = this.groupByStore(batches);
        for (const [key, group] of Object.entries(batchesByStore)) {
            const parts = key.split(':');
            const tenantId = parts[0];
            const storeId = parts[1] || '';
            const sampleBatch = group[0];

            if (!tenantId || !sampleBatch) continue;

            await this.createNotification(tenantId, storeId, 'warning', `⚠️ ${group.length} lotes vencem em ${days} dias`, `Analise promoções. Ex: ${sampleBatch.product.description}.`);
        }
    }

    private groupByStore(batches: Batch[]) {
        return batches.reduce((acc, batch) => {
            const key = `${batch.tenantId}:${batch.storeId}`;
            if (!acc[key]) acc[key] = [];
            acc[key].push(batch);
            return acc;
        }, {} as Record<string, Batch[]>);
    }

    private async createNotification(tenantId: string, storeId: string, type: 'expired' | 'warning', title: string, message: string) {
        const recipients = await this.userRepository.find({
            where: [{ tenantId, role: 'supervisor' }, { tenantId, storeId, role: 'store_manager' }]
        });
        const uniqueRecipients = [...new Map(recipients.map(u => [u.id, u])).values()];

        const notifications = uniqueRecipients.map(user => this.notificationRepository.create({
            tenantId, userId: user.id, title, message, type, isRead: false,
        }));

        if (notifications.length > 0) await this.notificationRepository.save(notifications);
    }
}
