
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WhatsAppService } from './services/whatsapp.service';
import { BatchNotificationService } from './services/batch-notification.service';
import { Batch } from '../../modules/products/entities/batch.entity';

@Module({
    imports: [
        ConfigModule,
        TypeOrmModule.forFeature([Batch]),
    ],
    providers: [
        {
            provide: 'INotificationChannel', // Token para injeção
            useClass: WhatsAppService,
        },
        WhatsAppService, // Disponível diretamente também
        BatchNotificationService, // Cron Job
    ],
    exports: ['INotificationChannel', WhatsAppService],
})
export class NotificationModule { }
