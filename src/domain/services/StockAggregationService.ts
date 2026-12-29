/**
 * StockAggregationService
 * Pure domain service for aggregating and calculating statistics
 * across multiple stock items.
 */

import { StockItem } from '../entities/StockItem';
import {
    type ExpirationStatusType,
    type RiskLevelType,
    ExpirationStatus,
    RiskLevel,
    type ExpirationThresholds,
    DEFAULT_THRESHOLDS,
} from '../rules';
import {
    classifyStockItems,
    type PrioritizedStockItem,
} from './StockClassificationService';

/**
 * Distribution of items by status (counts and percentages).
 */
export interface StatusDistribution {
    counts: {
        safe: number;
        warning: number;
        danger: number;
        expired: number;
        total: number;
    };
    percentages: {
        safe: number;
        warning: number;
        danger: number;
        expired: number;
    };
}

/**
 * Distribution of items by risk level.
 */
export interface RiskDistribution {
    counts: {
        none: number;
        low: number;
        medium: number;
        high: number;
        critical: number;
        total: number;
    };
    percentages: {
        none: number;
        low: number;
        medium: number;
        high: number;
        critical: number;
    };
}

/**
 * Complete stock statistics.
 */
export interface StockStatistics {
    totalItems: number;
    totalQuantity: number;
    statusDistribution: StatusDistribution;
    riskDistribution: RiskDistribution;
    averageDaysRemaining: number;
    itemsRequiringAction: number;
    itemsExpiredOrCritical: number;
    oldestExpiration: Date | null;
    newestExpiration: Date | null;
}

/**
 * Calculates the distribution of items by expiration status.
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @param thresholds - Optional custom thresholds
 * @returns Status distribution with counts and percentages
 */
export function calculateStatusDistribution(
    items: StockItem[],
    referenceDate: Date,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): StatusDistribution {
    const counts = {
        safe: 0,
        warning: 0,
        danger: 0,
        expired: 0,
        total: items.length,
    };

    for (const item of items) {
        const status = item.calculateStatus(referenceDate);
        counts[status]++;
    }

    const total = counts.total || 1; // Avoid division by zero

    return {
        counts,
        percentages: {
            safe: (counts.safe / total) * 100,
            warning: (counts.warning / total) * 100,
            danger: (counts.danger / total) * 100,
            expired: (counts.expired / total) * 100,
        },
    };
}

/**
 * Calculates the distribution of items by risk level.
 * 
 * @param prioritizedItems - Array of classified items
 * @returns Risk distribution with counts and percentages
 */
export function calculateRiskDistribution(
    prioritizedItems: PrioritizedStockItem[]
): RiskDistribution {
    const counts = {
        none: 0,
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
        total: prioritizedItems.length,
    };

    for (const { risk } of prioritizedItems) {
        counts[risk]++;
    }

    const total = counts.total || 1;

    return {
        counts,
        percentages: {
            none: (counts.none / total) * 100,
            low: (counts.low / total) * 100,
            medium: (counts.medium / total) * 100,
            high: (counts.high / total) * 100,
            critical: (counts.critical / total) * 100,
        },
    };
}

/**
 * Calculates the total quantity across all items.
 * 
 * @param items - Array of stock items
 * @returns Total quantity
 */
export function calculateTotalQuantity(items: StockItem[]): number {
    return items.reduce((sum, item) => sum + item.quantity.value, 0);
}

/**
 * Calculates the average days remaining across all items.
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @returns Average days remaining (0 if no items)
 */
export function calculateAverageDaysRemaining(
    items: StockItem[],
    referenceDate: Date
): number {
    if (items.length === 0) return 0;

    const totalDays = items.reduce(
        (sum, item) => sum + item.daysRemaining(referenceDate),
        0
    );

    return Math.round(totalDays / items.length);
}

/**
 * Finds the item with the oldest (nearest) expiration date.
 * 
 * @param items - Array of stock items
 * @returns The item with oldest expiration, or null if empty
 */
export function findOldestExpiration(items: StockItem[]): StockItem | null {
    if (items.length === 0) return null;

    return items.reduce((oldest, item) =>
        item.expirationDate.isBefore(oldest.expirationDate) ? item : oldest
    );
}

/**
 * Finds the item with the newest (furthest) expiration date.
 * 
 * @param items - Array of stock items
 * @returns The item with newest expiration, or null if empty
 */
export function findNewestExpiration(items: StockItem[]): StockItem | null {
    if (items.length === 0) return null;

    return items.reduce((newest, item) =>
        item.expirationDate.isAfter(newest.expirationDate) ? item : newest
    );
}

/**
 * Counts items requiring action (DANGER or EXPIRED).
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @returns Count of items requiring action
 */
export function countItemsRequiringAction(
    items: StockItem[],
    referenceDate: Date
): number {
    return items.filter(item => {
        const status = item.calculateStatus(referenceDate);
        return status === ExpirationStatus.DANGER || status === ExpirationStatus.EXPIRED;
    }).length;
}

/**
 * Counts items that are expired or at critical risk.
 * 
 * @param prioritizedItems - Array of classified items
 * @returns Count of expired/critical items
 */
export function countExpiredOrCritical(
    prioritizedItems: PrioritizedStockItem[]
): number {
    return prioritizedItems.filter(({ status, risk }) =>
        status === ExpirationStatus.EXPIRED || risk === RiskLevel.CRITICAL
    ).length;
}

/**
 * Calculates complete stock statistics.
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @param thresholds - Optional custom thresholds
 * @returns Complete statistics object
 */
export function calculateStockStatistics(
    items: StockItem[],
    referenceDate: Date,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): StockStatistics {
    const prioritized = classifyStockItems(items, referenceDate, thresholds);
    const statusDistribution = calculateStatusDistribution(items, referenceDate, thresholds);
    const riskDistribution = calculateRiskDistribution(prioritized);

    const oldest = findOldestExpiration(items);
    const newest = findNewestExpiration(items);

    return {
        totalItems: items.length,
        totalQuantity: calculateTotalQuantity(items),
        statusDistribution,
        riskDistribution,
        averageDaysRemaining: calculateAverageDaysRemaining(items, referenceDate),
        itemsRequiringAction: countItemsRequiringAction(items, referenceDate),
        itemsExpiredOrCritical: countExpiredOrCritical(prioritized),
        oldestExpiration: oldest?.expirationDate.value ?? null,
        newestExpiration: newest?.expirationDate.value ?? null,
    };
}

/**
 * Generates a summary suitable for dashboard display.
 * 
 * @param stats - Pre-calculated statistics
 * @returns Summary object with key metrics
 */
export function generateDashboardSummary(stats: StockStatistics): {
    totalItems: number;
    criticalCount: number;
    criticalPercentage: number;
    attentionCount: number;
    safePercentage: number;
    averageDays: number;
} {
    return {
        totalItems: stats.totalItems,
        criticalCount: stats.statusDistribution.counts.expired + stats.statusDistribution.counts.danger,
        criticalPercentage: stats.statusDistribution.percentages.expired + stats.statusDistribution.percentages.danger,
        attentionCount: stats.itemsRequiringAction,
        safePercentage: stats.statusDistribution.percentages.safe,
        averageDays: stats.averageDaysRemaining,
    };
}

/**
 * Calculates quantity distribution by status.
 * 
 * @param items - Array of stock items
 * @param referenceDate - The current date
 * @returns Quantity totals by status
 */
export function calculateQuantityByStatus(
    items: StockItem[],
    referenceDate: Date
): Record<ExpirationStatusType, number> {
    const result: Record<ExpirationStatusType, number> = {
        safe: 0,
        warning: 0,
        danger: 0,
        expired: 0,
    };

    for (const item of items) {
        const status = item.calculateStatus(referenceDate);
        result[status] += item.quantity.value;
    }

    return result;
}
