import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOneOptions, Repository } from 'typeorm';
import { Product } from '../../modules/products/entities/product.entity';
import { IProductRepository } from '../../domain/repositories/IProductRepository';

@Injectable()
export class TypeOrmProductRepository implements IProductRepository {
    constructor(
        @InjectRepository(Product)
        private readonly typeOrmRepo: Repository<Product>,
    ) { }

    async findOne(options: FindOneOptions<Product>): Promise<Product | null> {
        return this.typeOrmRepo.findOne(options);
    }

    async save(product: Product): Promise<Product> {
        return this.typeOrmRepo.save(product);
    }
}
