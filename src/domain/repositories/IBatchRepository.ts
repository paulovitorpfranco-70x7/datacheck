import type { Batch } from '../entities/Batch';

/**
 * Batch Repository Interface
 * Defines the contract for batch/lot data access operations
 */
export interface IBatchRepository {
    /**
     * Find all batches with optional filtering
     */
    findAll(filters?: BatchFilters): Promise<Batch[]>;

    /**
     * Find a batch by ID
     */
    findById(id: string): Promise<Batch | null>;

    /**
     * Get batches by product ID
     */
    findByProductId(productId: string): Promise<Batch[]>;

    /**
     * Get urgent batches (sorted by expiration)
     */
    getUrgent(limit?: number): Promise<Batch[]>;

    /**
     * Get batches by status
     */
    getByStatus(status: Batch['status']): Promise<Batch[]>;

    /**
     * Get batch statistics
     */
    getStats(): Promise<BatchStats>;

    /**
     * Create a new batch
     */
    create(batch: CreateBatchDTO): Promise<Batch>;

    /**
     * Update a batch
     */
    update(id: string, batch: UpdateBatchDTO): Promise<Batch>;

    /**
     * Mark batch as checked
     */
    markAsChecked(id: string, checkedById: string): Promise<Batch>;

    /**
     * Delete a batch
     */
    delete(id: string): Promise<void>;
}

/**
 * DTOs and Types
 */
export interface BatchFilters {
    status?: Batch['status'];
    productId?: string;
    registeredById?: string;
    search?: string;
}

export interface CreateBatchDTO {
    productId: string;
    ean: string;
    description: string;
    quantity: number;
    expirationDate: Date;
    registeredById: string;
}

export interface UpdateBatchDTO {
    quantity?: number;
    expirationDate?: Date;
}

export interface BatchStats {
    total: number;
    safe: number;
    warning: number;
    danger: number;
    expired: number;
}
