/**
 * StockWritePort
 *
 * Application Layer - Port interface for writing stock data.
 * Implemented by the Infrastructure Layer.
 */

import type { StockItem } from '../../domain/entities/StockItem';

/**
 * Port for writing stock data.
 */
export interface StockWritePort {
    withdraw(stockItemId: string, quantity: number, reason: string, withdrawnBy: string): Promise<void>;
    save(item: StockItem): Promise<void>;
}
