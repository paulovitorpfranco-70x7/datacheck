/**
 * StockReadPort
 *
 * Application Layer - Port interface for reading stock data.
 * Implemented by the Infrastructure Layer.
 */

import type { StockItem } from '../../domain/entities/StockItem';

/**
 * Port for reading stock data.
 */
export interface StockReadPort {
    findAll(): Promise<StockItem[]>;
    findUrgent(): Promise<StockItem[]>;
    findByStatus(status: string): Promise<StockItem[]>;
    findById(id: string): Promise<StockItem | null>;
}
