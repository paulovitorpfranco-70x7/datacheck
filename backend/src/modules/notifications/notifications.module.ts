import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { Batch } from '../products/entities/batch.entity';
import { UserOrmEntity } from '../../infrastructure/auth/persistence/user.orm-entity';
import { ExpirationCheckerJob } from './jobs/expiration-checker.job';
import { NotificationsService } from './services/notifications.service';
import { NotificationsController } from './controllers/notifications.controller';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Notification,
            Batch,
            UserOrmEntity
        ]),
    ],
    providers: [
        ExpirationCheckerJob,
        NotificationsService,
    ],
    controllers: [
        NotificationsController,
    ],
    exports: [
        NotificationsService,
    ],
})
export class NotificationsModule { }
