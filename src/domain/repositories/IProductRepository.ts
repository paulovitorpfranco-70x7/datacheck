import type { Product } from '../entities/Product';
import type { ProductCatalog } from '../entities/ProductCatalog';

/**
 * Product Repository Interface
 * Defines the contract for product data access operations
 */
export interface IProductRepository {
    /**
     * Find all products with optional filtering
     */
    findAll(filters?: ProductFilters): Promise<Product[]>;

    /**
     * Find a product by ID
     */
    findById(id: string): Promise<Product | null>;

    /**
     * Find a product by EAN code
     */
    findByEan(ean: string): Promise<ProductCatalog | null>;

    /**
     * Get products grouped by status
     */
    getByStatus(status: Product['status']): Promise<Product[]>;

    /**
     * Get urgent products (sorted by days remaining)
     */
    getUrgent(limit?: number): Promise<Product[]>;

    /**
     * Create a new product batch
     */
    create(product: CreateProductDTO): Promise<Product>;

    /**
     * Update a product batch
     */
    update(id: string, product: UpdateProductDTO): Promise<Product>;

    /**
     * Delete a product batch
     */
    delete(id: string): Promise<void>;
}

/**
 * DTOs (Data Transfer Objects)
 */
export interface ProductFilters {
    status?: Product['status'];
    ean?: string;
    search?: string;
}

export interface CreateProductDTO {
    ean: string;
    description: string;
    quantity: number;
    expirationDate: Date;
}

export interface UpdateProductDTO {
    quantity?: number;
    expirationDate?: Date;
    checkedBy?: string;
    checkedAt?: Date;
}
