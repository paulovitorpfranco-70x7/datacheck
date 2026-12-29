import type { ProductStatusType } from '../value-objects/ProductStatus';

// Product entity - represents a batch of products with expiration tracking
export interface Product {
    id: string;
    ean: string;
    description: string;
    quantity: number;
    expirationDate: Date;
    daysRemaining: number;
    status: ProductStatusType;
    checkedBy?: string;
    checkedAt?: Date;
}
