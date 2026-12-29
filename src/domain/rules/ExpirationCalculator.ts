/**
 * ExpirationCalculator
 * Pure functions for calculating expiration-related values.
 * 
 * All functions are:
 * - Pure (no side effects)
 * - Deterministic (same inputs = same outputs)
 * - Parameterized (receive dates and thresholds as arguments)
 */

import { ExpirationStatus, type ExpirationStatusType } from './ExpirationStatus';
import { RiskLevel, type RiskLevelType } from './RiskLevel';

/**
 * Thresholds for expiration status calculation.
 * Defaults match pharmacy industry standards.
 */
export interface ExpirationThresholds {
    /** Days at or above which status is SAFE (default: 120) */
    safe: number;
    /** Days at or above which status is WARNING (default: 46) */
    warning: number;
    /** Days at or above which status is DANGER (default: 30) */
    danger: number;
    /** Below this threshold, status is EXPIRED (derived from danger) */
}

/**
 * Default thresholds for pharmacy expiration management.
 * Can be overridden per-tenant or per-product category.
 */
export const DEFAULT_THRESHOLDS: ExpirationThresholds = {
    safe: 120,
    warning: 46,
    danger: 30,
};

/**
 * Validates that thresholds are consistent.
 * @returns true if valid (safe > warning > danger > 0)
 */
export function validateThresholds(thresholds: ExpirationThresholds): boolean {
    return (
        thresholds.safe > thresholds.warning &&
        thresholds.warning > thresholds.danger &&
        thresholds.danger > 0
    );
}

/**
 * Calculates the number of days between two dates.
 * Returns positive if target is in the future, negative if in the past.
 * 
 * @param expirationDate - The expiration date
 * @param referenceDate - The reference date (typically "today")
 * @returns Number of days (can be negative)
 */
export function calculateDaysRemaining(
    expirationDate: Date,
    referenceDate: Date
): number {
    const diffMs = expirationDate.getTime() - referenceDate.getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Calculates expiration status based on days remaining and thresholds.
 * 
 * @param daysRemaining - Number of days until expiration
 * @param thresholds - Custom thresholds (optional, uses defaults)
 * @returns The calculated expiration status
 */
export function calculateExpirationStatus(
    daysRemaining: number,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): ExpirationStatusType {
    if (daysRemaining >= thresholds.safe) return ExpirationStatus.SAFE;
    if (daysRemaining >= thresholds.warning) return ExpirationStatus.WARNING;
    if (daysRemaining >= thresholds.danger) return ExpirationStatus.DANGER;
    return ExpirationStatus.EXPIRED;
}

/**
 * Calculates expiration status directly from dates.
 * Convenience function that combines daysRemaining and status calculation.
 * 
 * @param expirationDate - The expiration date
 * @param referenceDate - The reference date
 * @param thresholds - Custom thresholds (optional)
 * @returns Object with daysRemaining and status
 */
export function calculateExpirationInfo(
    expirationDate: Date,
    referenceDate: Date,
    thresholds: ExpirationThresholds = DEFAULT_THRESHOLDS
): { daysRemaining: number; status: ExpirationStatusType } {
    const daysRemaining = calculateDaysRemaining(expirationDate, referenceDate);
    const status = calculateExpirationStatus(daysRemaining, thresholds);
    return { daysRemaining, status };
}

/**
 * Configuration for risk calculation.
 */
export interface RiskCalculationConfig {
    /** Value threshold for high-value consideration */
    highValueThreshold?: number;
    /** Custom expiration thresholds */
    expirationThresholds?: ExpirationThresholds;
}

/**
 * Calculates risk level based on expiration status and optional value.
 * 
 * Risk mapping:
 * - SAFE → NONE/LOW (depending on value)
 * - WARNING → LOW/MEDIUM (depending on value)
 * - DANGER → MEDIUM/HIGH (depending on value)
 * - EXPIRED → HIGH/CRITICAL (depending on value)
 * 
 * @param status - The expiration status
 * @param itemValue - Optional monetary value of the item
 * @param config - Optional configuration
 * @returns The calculated risk level
 */
export function calculateRiskFromStatus(
    status: ExpirationStatusType,
    itemValue?: number,
    config?: RiskCalculationConfig
): RiskLevelType {
    const isHighValue = itemValue !== undefined &&
        itemValue >= (config?.highValueThreshold ?? 100);

    switch (status) {
        case ExpirationStatus.SAFE:
            return isHighValue ? RiskLevel.LOW : RiskLevel.NONE;
        case ExpirationStatus.WARNING:
            return isHighValue ? RiskLevel.MEDIUM : RiskLevel.LOW;
        case ExpirationStatus.DANGER:
            return isHighValue ? RiskLevel.HIGH : RiskLevel.MEDIUM;
        case ExpirationStatus.EXPIRED:
            return isHighValue ? RiskLevel.CRITICAL : RiskLevel.HIGH;
        default:
            return RiskLevel.NONE;
    }
}

/**
 * Calculates risk level directly from days remaining.
 * 
 * @param daysRemaining - Days until expiration
 * @param itemValue - Optional monetary value
 * @param config - Optional configuration
 * @returns The calculated risk level
 */
export function calculateRiskFromDays(
    daysRemaining: number,
    itemValue?: number,
    config?: RiskCalculationConfig
): RiskLevelType {
    const status = calculateExpirationStatus(
        daysRemaining,
        config?.expirationThresholds ?? DEFAULT_THRESHOLDS
    );
    return calculateRiskFromStatus(status, itemValue, config);
}

/**
 * Full expiration and risk calculation from dates.
 * Most comprehensive calculation function.
 * 
 * @param expirationDate - The expiration date
 * @param referenceDate - The reference date
 * @param itemValue - Optional monetary value
 * @param config - Optional configuration
 * @returns Complete calculation results
 */
export function calculateFullExpirationInfo(
    expirationDate: Date,
    referenceDate: Date,
    itemValue?: number,
    config?: RiskCalculationConfig
): {
    daysRemaining: number;
    status: ExpirationStatusType;
    risk: RiskLevelType;
    isExpired: boolean;
    requiresAction: boolean;
} {
    const thresholds = config?.expirationThresholds ?? DEFAULT_THRESHOLDS;
    const daysRemaining = calculateDaysRemaining(expirationDate, referenceDate);
    const status = calculateExpirationStatus(daysRemaining, thresholds);
    const risk = calculateRiskFromStatus(status, itemValue, config);

    return {
        daysRemaining,
        status,
        risk,
        isExpired: daysRemaining < thresholds.danger,
        requiresAction: status === ExpirationStatus.DANGER || status === ExpirationStatus.EXPIRED,
    };
}

/**
 * Calculates the priority score for an item (for sorting).
 * Higher score = higher priority (more urgent).
 * 
 * @param daysRemaining - Days until expiration
 * @param quantity - Quantity of items (optional, affects priority)
 * @param value - Monetary value (optional, affects priority)
 * @returns Priority score (higher = more urgent)
 */
export function calculatePriorityScore(
    daysRemaining: number,
    quantity?: number,
    value?: number
): number {
    // Base score: inverse of days remaining (capped at 1000)
    const baseScore = Math.max(0, 1000 - daysRemaining * 3);

    // Quantity multiplier (more items = higher priority)
    const qtyMultiplier = quantity ? Math.min(1.5, 1 + (quantity / 100)) : 1;

    // Value multiplier (higher value = higher priority)
    const valueMultiplier = value ? Math.min(2, 1 + (value / 500)) : 1;

    return Math.round(baseScore * qtyMultiplier * valueMultiplier);
}

/**
 * Determines if an item should be withdrawn from sales.
 * 
 * @param daysRemaining - Days until expiration
 * @param withdrawalThreshold - Days before expiration to withdraw (default: 30)
 * @returns true if item should be withdrawn
 */
export function shouldWithdraw(
    daysRemaining: number,
    withdrawalThreshold: number = 30
): boolean {
    return daysRemaining < withdrawalThreshold;
}

/**
 * Calculates the "sell by" date based on expiration and threshold.
 * 
 * @param expirationDate - The expiration date
 * @param bufferDays - Days before expiration to stop selling (default: 30)
 * @returns The last date item should be sold
 */
export function calculateSellByDate(
    expirationDate: Date,
    bufferDays: number = 30
): Date {
    const sellBy = new Date(expirationDate.getTime());
    sellBy.setDate(sellBy.getDate() - bufferDays);
    return sellBy;
}
