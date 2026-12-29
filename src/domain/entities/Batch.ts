import type { ProductStatusType } from '../value-objects/ProductStatus';

// Batch entity - represents a specific batch/lot of a product
export interface Batch {
    id: string;
    productId: string;
    ean: string;
    description: string;
    quantity: number;
    expirationDate: Date;
    daysRemaining: number;
    status: ProductStatusType;
    registeredById: string;
    registeredBy?: string;
    checkedById?: string;
    checkedBy?: string;
    checkedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}
