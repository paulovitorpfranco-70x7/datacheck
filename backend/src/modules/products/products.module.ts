import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product, Batch } from './entities';
import { ImportService } from './services/import.service';
import { BatchService } from './services/batch.service';
import { ProductsController } from './controllers/products.controller';
import { BatchController } from './controllers/batch.controller';
import { TypeOrmBatchRepository } from '../../infrastructure/repositories/TypeOrmBatchRepository';
import { TypeOrmProductRepository } from '../../infrastructure/repositories/TypeOrmProductRepository';

@Module({
    imports: [TypeOrmModule.forFeature([Product, Batch])],
    controllers: [ProductsController, BatchController],
    providers: [
        ImportService,
        BatchService,
        {
            provide: 'IBatchRepository',
            useClass: TypeOrmBatchRepository,
        },
        {
            provide: 'IProductRepository',
            useClass: TypeOrmProductRepository,
        },
    ],
    exports: [TypeOrmModule, ImportService, BatchService],
})
export class ProductsModule { }

