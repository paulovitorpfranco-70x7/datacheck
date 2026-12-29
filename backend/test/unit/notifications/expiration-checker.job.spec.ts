import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ExpirationCheckerJob } from '@/modules/notifications/jobs/expiration-checker.job';
import { Batch } from '@/modules/products/entities/batch.entity';
import { Notification } from '@/modules/notifications/entities/notification.entity';
import { UserOrmEntity } from '@/infrastructure/auth/persistence/user.orm-entity';

describe('ExpirationCheckerJob', () => {
    let job: ExpirationCheckerJob;
    let batchRepository: any;
    let notificationRepository: any;
    let userRepository: any;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ExpirationCheckerJob,
                { provide: getRepositoryToken(Batch), useValue: { find: jest.fn() } },
                { provide: getRepositoryToken(Notification), useValue: { create: jest.fn(), save: jest.fn() } },
                { provide: getRepositoryToken(UserOrmEntity), useValue: { find: jest.fn() } },
            ],
        }).compile();

        job = module.get<ExpirationCheckerJob>(ExpirationCheckerJob);
        batchRepository = module.get(getRepositoryToken(Batch));
        notificationRepository = module.get(getRepositoryToken(Notification));
        userRepository = module.get(getRepositoryToken(UserOrmEntity));
    });

    it('should be defined', () => {
        expect(job).toBeDefined();
    });

    it('should create notifications for expired batches', async () => {
        // Mock Batches
        const mockBatches = [{ tenantId: 'tenant-1', storeId: 'store-1', product: { description: 'Expiring Product' }, quantity: 10 }];
        batchRepository.find.mockResolvedValueOnce(mockBatches); // checkExpired
        batchRepository.find.mockResolvedValue([]); // other checks

        // Mock Users
        const mockUsers = [{ id: 'user-1' }];
        userRepository.find.mockResolvedValue(mockUsers);

        // Mock Create Notification
        const mockNotification = { id: 'notif-1' };
        notificationRepository.create.mockReturnValue(mockNotification);
        notificationRepository.save.mockResolvedValue([mockNotification]);

        await job.handleDailyCheck();

        expect(batchRepository.find).toHaveBeenCalled();
        expect(userRepository.find).toHaveBeenCalled();
        expect(notificationRepository.create).toHaveBeenCalledWith(expect.objectContaining({ type: 'expired', userId: 'user-1' }));
        expect(notificationRepository.save).toHaveBeenCalled();
    });

    it('should create notifications for batches expiring soon', async () => {
        const mockBatches = [{ tenantId: 'tenant-1', storeId: 'store-1', product: { description: 'Warning Product' }, quantity: 10 }];
        // Sequence: expired (empty), warning 30 (found), warning 7 (empty)
        batchRepository.find.mockResolvedValueOnce([]);
        batchRepository.find.mockResolvedValueOnce(mockBatches);
        batchRepository.find.mockResolvedValueOnce([]);

        // Mock Users
        const mockUsers = [{ id: 'user-1' }];
        userRepository.find.mockResolvedValue(mockUsers);

        const mockNotification = {};
        notificationRepository.create.mockReturnValue(mockNotification);
        notificationRepository.save.mockResolvedValue([]);

        await job.handleDailyCheck();

        expect(notificationRepository.create).toHaveBeenCalledWith(expect.objectContaining({ type: 'warning', userId: 'user-1' }));
    });
});
