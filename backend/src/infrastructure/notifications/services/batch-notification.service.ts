import { Injectable, Logger, Inject } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Batch } from '../../../modules/products/entities/batch.entity';
import { INotificationChannel } from '../../../application/notifications/ports/notification-channel.interface';

@Injectable()
export class BatchNotificationService {
    private readonly logger = new Logger(BatchNotificationService.name);

    constructor(
        @InjectRepository(Batch)
        private batchRepository: Repository<Batch>,
        @Inject('INotificationChannel')
        private notificationChannel: INotificationChannel,
        private configService: ConfigService,
    ) { }

    // Executar todo dia às 08:00 AM
    @Cron('0 8 * * *')
    async handleDailyNotifications() {
        this.logger.log('Starting daily batch expiration check...');

        const adminPhone = this.configService.get<string>('WHATSAPP_ADMIN_PHONE');
        if (!adminPhone) {
            this.logger.warn('WHATSAPP_ADMIN_PHONE not set. Skipping notifications.');
            return;
        }

        // Definir intervalos de alerta (30, 15, 5 dias)
        const alerts = [30, 15, 5];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (const days of alerts) {
            const targetDate = new Date(today);
            targetDate.setDate(today.getDate() + days);

            const startOfDay = new Date(targetDate);
            startOfDay.setHours(0, 0, 0, 0);

            const endOfDay = new Date(targetDate);
            endOfDay.setHours(23, 59, 59, 999);

            const batches = await this.batchRepository.find({
                where: {
                    expirationDate: Between(startOfDay, endOfDay),
                    quantity: MoreThan(0) // Apenas com estoque
                },
                relations: ['product'],
            });

            if (batches.length > 0) {
                const message = this.buildMessage(batches, days);
                await this.notificationChannel.send(adminPhone, message);
                this.logger.log(`Sent notification for ${batches.length} batches expiring in ${days} days.`);
            }
        }

        this.logger.log('Daily check completed.');
    }

    private buildMessage(batches: Batch[], days: number): string {
        const header = `🚨 *ALERTA DE VENCIMENTO (${days} DIAS)*\n\n`;
        const items = batches.map(b =>
            `- ${b.product.description}: ${b.quantity} un (Lote: ${b.batchNumber || 'N/A'})`
        ).join('\n');

        return `${header}${items}\n\nVerifique o sistema para mais detalhes.`;
    }
}
