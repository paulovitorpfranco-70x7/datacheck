/**
 * StockClassificationService
 * Pure domain service for classifying and organizing stock items.
 * 
 * Handles operations that span multiple entities or require
 * complex classification logic.
 */

import { StockItem } from '../entities/StockItem';
import {
    type ExpirationStatusType,
    type RiskLevelType,
    ExpirationStatus,
    RiskLevel,
    calculateFullExpirationInfo,
    calculatePriorityScore,
    type ExpirationThresholds,
    DEFAULT_THRESHOLDS,
} from '../rules';

/**
 * Stock items grouped by expiration status.
 */
export interface StockByStatus {
    safe: StockItem[];
    warning: StockItem[];
    danger: StockItem[];
    expired: StockItem[];
}

/**
 * Stock items grouped by risk level.
 */
export interface StockByRisk {
    none: StockItem[];
    low: StockItem[];
    medium: StockItem[];
    high: StockItem[];
    critical: StockItem[];
}

/**
 * Priority-scored stock item for sorting.
 */
export interface PrioritizedStockItem {
    item: StockItem;
    daysRemaining: number;
    status: ExpirationStatusType;
    risk: RiskLevelType;
    priorityScore: number;
}

/**
 * Classifies a single stock item with full expiration info.
 * 
 * @param item - The stock item to classify
 * @param referenceDate - The current date
 * @param thresholds - Optional custom thresholds
 * @returns Prioritized stock item with calculated values
 */
export function classifyStockItem(
    item: StockItem,
    referenceDate: Date,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): PrioritizedStockItem {
    const info = calculateFullExpirationInfo(
        item.expirationDate.value,
        referenceDate,
        item.quantity.value, // use quantity as value proxy
        { expirationThresholds: thresholds }
    );

    const priorityScore = calculatePriorityScore(
        info.daysRemaining,
        item.quantity.value
    );

    return {
        item,
        daysRemaining: info.daysRemaining,
        status: info.status,
        risk: info.risk,
        priorityScore,
    };
}

/**
 * Classifies multiple stock items.
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @param thresholds - Optional custom thresholds
 * @returns Array of prioritized items
 */
export function classifyStockItems(
    items: StockItem[],
    referenceDate: Date,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): PrioritizedStockItem[] {
    return items.map(item => classifyStockItem(item, referenceDate, thresholds));
}

/**
 * Groups stock items by expiration status.
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @param thresholds - Optional custom thresholds
 * @returns Items grouped by status
 */
export function groupByStatus(
    items: StockItem[],
    referenceDate: Date,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): StockByStatus {
    const result: StockByStatus = {
        safe: [],
        warning: [],
        danger: [],
        expired: [],
    };

    for (const item of items) {
        const status = item.calculateStatus(referenceDate);
        result[status].push(item);
    }

    return result;
}

/**
 * Groups stock items by risk level.
 * 
 * @param prioritizedItems - Array of already-classified items
 * @returns Items grouped by risk level
 */
export function groupByRisk(
    prioritizedItems: PrioritizedStockItem[]
): StockByRisk {
    const result: StockByRisk = {
        none: [],
        low: [],
        medium: [],
        high: [],
        critical: [],
    };

    for (const { item, risk } of prioritizedItems) {
        result[risk].push(item);
    }

    return result;
}

/**
 * Sorts stock items by priority (most urgent first).
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @param thresholds - Optional custom thresholds
 * @returns Sorted array of prioritized items
 */
export function sortByPriority(
    items: StockItem[],
    referenceDate: Date,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): PrioritizedStockItem[] {
    const classified = classifyStockItems(items, referenceDate, thresholds);
    return classified.sort((a, b) => b.priorityScore - a.priorityScore);
}

/**
 * Gets the most urgent items (top N by priority).
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @param limit - Maximum number of items to return
 * @param thresholds - Optional custom thresholds
 * @returns Top N most urgent items
 */
export function getUrgentItems(
    items: StockItem[],
    referenceDate: Date,
    limit: number = 10,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): PrioritizedStockItem[] {
    return sortByPriority(items, referenceDate, thresholds).slice(0, limit);
}

/**
 * Filters items that require immediate action.
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @param thresholds - Optional custom thresholds
 * @returns Items with DANGER or EXPIRED status
 */
export function getItemsRequiringAction(
    items: StockItem[],
    referenceDate: Date,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): StockItem[] {
    return items.filter(item => {
        const status = item.calculateStatus(referenceDate);
        return status === ExpirationStatus.DANGER || status === ExpirationStatus.EXPIRED;
    });
}

/**
 * Filters items that should be withdrawn from sales.
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @param withdrawalThreshold - Days before expiration to withdraw (default: 30)
 * @returns Items that should be withdrawn
 */
export function getItemsToWithdraw(
    items: StockItem[],
    referenceDate: Date,
    withdrawalThreshold: number = 30
): StockItem[] {
    return items.filter(item =>
        item.daysRemaining(referenceDate) < withdrawalThreshold
    );
}

/**
 * Filters items by status.
 * 
 * @param items - Array of stock items
 * @param status - The status to filter by
 * @param referenceDate - The current date
 * @returns Items matching the specified status
 */
export function filterByStatus(
    items: StockItem[],
    status: ExpirationStatusType,
    referenceDate: Date
): StockItem[] {
    return items.filter(item => item.calculateStatus(referenceDate) === status);
}

/**
 * Finds items by EAN.
 * 
 * @param items - Array of stock items
 * @param ean - The EAN to search for
 * @returns Items matching the EAN
 */
export function findByEAN(
    items: StockItem[],
    ean: string
): StockItem[] {
    return items.filter(item => item.ean.value === ean);
}

/**
 * Finds items by product ID.
 * 
 * @param items - Array of stock items
 * @param productId - The product ID to search for
 * @returns Items matching the product ID
 */
export function findByProductId(
    items: StockItem[],
    productId: string
): StockItem[] {
    return items.filter(item => item.productId.value === productId);
}
