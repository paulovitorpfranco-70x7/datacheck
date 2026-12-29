import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { BatchService } from '@/modules/products/services/batch.service';
import { Batch } from '@/modules/products/entities/batch.entity';
import { Product } from '@/modules/products/entities/product.entity';
import { IBatchRepository } from '@/domain/repositories/IBatchRepository';
import { IProductRepository } from '@/domain/repositories/IProductRepository';

describe('BatchService', () => {
    let service: BatchService;
    let batchRepository: jest.Mocked<IBatchRepository>;
    let productRepository: jest.Mocked<IProductRepository>;

    const mockTenantId = 'tenant-123';
    const mockStoreId = 'store-456';
    const mockUserId = 'user-789';
    const managerScope = { tenantId: mockTenantId, storeId: mockStoreId, userId: mockUserId, role: 'store_manager' };

    const mockProduct = {
        id: 'product-1',
        ean: '7891234567890',
        description: 'Test Product',
        averageCost: 10.5,
        stockCurve: 'A' as const,
        unitsPerPackage: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
    } as Product;

    const mockBatch = {
        id: 'batch-1',
        productId: 'product-1',
        quantity: 100,
        expirationDate: new Date('2026-12-31'),
        batchNumber: 'BATCH001',
        tenantId: mockTenantId,
        storeId: mockStoreId,
        createdByUserId: mockUserId,
        createdAt: new Date(),
        updatedAt: new Date(),
        product: mockProduct,
    } as Batch;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                BatchService,
                {
                    provide: 'IBatchRepository',
                    useValue: {
                        create: jest.fn(),
                        save: jest.fn(),
                        findOne: jest.fn(),
                        createQueryBuilder: jest.fn(),
                        delete: jest.fn(),
                        remove: jest.fn(),
                        count: jest.fn(),
                    },
                },
                {
                    provide: 'IProductRepository',
                    useValue: {
                        findOne: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<BatchService>(BatchService);
        batchRepository = module.get('IBatchRepository');
        productRepository = module.get('IProductRepository');
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('create', () => {
        it('should create a batch successfully', async () => {
            const createData = {
                productId: 'product-1',
                quantity: 50,
                expirationDate: new Date('2026-12-31'),
                batchNumber: 'BATCH001',
            };

            productRepository.findOne.mockResolvedValue(mockProduct);
            batchRepository.create.mockReturnValue(mockBatch);
            batchRepository.save.mockResolvedValue(mockBatch);

            const result = await service.create(mockTenantId, mockStoreId, mockUserId, createData);

            expect(productRepository.findOne).toHaveBeenCalledWith({
                where: { id: createData.productId },
            });
            expect(batchRepository.create).toHaveBeenCalled();
            expect(batchRepository.save).toHaveBeenCalled();
            expect(result).toEqual(mockBatch);
        });

        it('should throw NotFoundException when product does not exist', async () => {
            const createData = {
                productId: 'invalid-product',
                quantity: 50,
                expirationDate: new Date('2026-12-31'),
            };

            productRepository.findOne.mockResolvedValue(null);

            await expect(
                service.create(mockTenantId, mockStoreId, mockUserId, createData)
            ).rejects.toThrow(NotFoundException);
        });
    });

    describe('createByEan', () => {
        it('should create a batch by EAN successfully', async () => {
            const createData = {
                ean: '7891234567890',
                quantity: 50,
                expirationDate: new Date('2026-12-31'),
                batchNumber: 'BATCH001',
            };

            productRepository.findOne.mockResolvedValue(mockProduct);
            batchRepository.create.mockReturnValue(mockBatch);
            batchRepository.save.mockResolvedValue(mockBatch);

            const result = await service.createByEan(mockTenantId, mockStoreId, mockUserId, createData);

            expect(productRepository.findOne).toHaveBeenCalledWith({
                where: { ean: createData.ean },
            });
            expect(result).toHaveProperty('product');
            expect(result.product).toEqual(mockProduct);
        });

        it('should throw NotFoundException when product with EAN does not exist', async () => {
            const createData = {
                ean: 'invalid-ean',
                quantity: 50,
                expirationDate: new Date('2026-12-31'),
            };

            productRepository.findOne.mockResolvedValue(null);

            await expect(
                service.createByEan(mockTenantId, mockStoreId, mockUserId, createData)
            ).rejects.toThrow(NotFoundException);
        });
    });

    describe('update', () => {
        it('should update a batch successfully', async () => {
            const updateData = {
                quantity: 75,
                expirationDate: new Date('2027-01-31'),
            };

            const updatedBatch = { ...mockBatch, ...updateData };

            batchRepository.findOne.mockResolvedValue(mockBatch);
            batchRepository.save.mockResolvedValue(updatedBatch as Batch);

            const result = await service.update(managerScope, 'batch-1', updateData);

            expect(batchRepository.findOne).toHaveBeenCalledWith({
                where: { id: 'batch-1', tenantId: mockTenantId, storeId: mockStoreId },
                relations: ['product'],
            });
            expect(batchRepository.save).toHaveBeenCalled();
            expect(result.quantity).toBe(75);
        });

        it('should throw NotFoundException when batch does not exist', async () => {
            batchRepository.findOne.mockResolvedValue(null);

            await expect(
                service.update(managerScope, 'invalid-batch', { quantity: 50 })
            ).rejects.toThrow(NotFoundException);
        });
    });

    describe('delete', () => {
        it('should delete a batch successfully', async () => {
            batchRepository.findOne.mockResolvedValue(mockBatch);
            batchRepository.remove = jest.fn().mockResolvedValue(mockBatch);

            await service.delete(managerScope, 'batch-1');

            expect(batchRepository.findOne).toHaveBeenCalledWith({
                where: { id: 'batch-1', tenantId: mockTenantId, storeId: mockStoreId },
                relations: ['product'],
            });
            expect(batchRepository.remove).toHaveBeenCalledWith(mockBatch);
        });

        it('should throw NotFoundException when batch does not exist', async () => {
            batchRepository.findOne.mockResolvedValue(null);

            await expect(
                service.delete(managerScope, 'invalid-batch')
            ).rejects.toThrow(NotFoundException);
        });
    });

    describe('getStats', () => {
        it('should return batch statistics', async () => {
            batchRepository.count = jest.fn()
                .mockResolvedValueOnce(100) // total
                .mockResolvedValueOnce(10)  // expired
                .mockResolvedValueOnce(20)  // danger
                .mockResolvedValueOnce(30); // warning

            const result = await service.getStats(mockTenantId, mockStoreId, 'employee', mockUserId);

            expect(batchRepository.count).toHaveBeenCalledTimes(4);
            expect(result).toBeDefined();
            expect(result.total).toBe(100);
            expect(result.byStatus.expired).toBe(10);
            expect(result.byStatus.danger).toBe(20);
            expect(result.byStatus.warning).toBe(30);
            expect(result.byStatus.safe).toBe(40);
        });
    });

    describe('findOne', () => {
        it('limits an employee to their own batches', async () => {
            batchRepository.findOne.mockResolvedValue(mockBatch);

            await service.findOne({ ...managerScope, role: 'employee' }, 'batch-1');

            expect(batchRepository.findOne).toHaveBeenCalledWith({
                where: { id: 'batch-1', tenantId: mockTenantId, storeId: mockStoreId, createdByUserId: mockUserId },
                relations: ['product'],
            });
        });

        it('does not filter by store for a supervisor', async () => {
            batchRepository.findOne.mockResolvedValue(mockBatch);

            await service.findOne({ ...managerScope, role: 'supervisor', storeId: null }, 'batch-1');

            expect(batchRepository.findOne).toHaveBeenCalledWith({
                where: { id: 'batch-1', tenantId: mockTenantId },
                relations: ['product'],
            });
        });
    });
});
