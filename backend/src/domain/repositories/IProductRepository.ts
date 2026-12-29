import { FindOneOptions } from 'typeorm';
import { Product } from '../../modules/products/entities/product.entity';

export interface IProductRepository {
    findOne(options: FindOneOptions<Product>): Promise<Product | null>;
    save(product: Product): Promise<Product>;
}
