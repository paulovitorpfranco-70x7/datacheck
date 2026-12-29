
import { Product } from '../../modules/products/entities/product.entity';

export interface IProductRepository {
    findOne(options: any): Promise<Product | null>;
    save(product: Product): Promise<Product>;
}
