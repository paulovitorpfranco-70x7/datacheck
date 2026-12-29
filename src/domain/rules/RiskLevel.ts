/**
 * RiskLevel
 * Represents the business risk level associated with inventory items.
 * 
 * Risk is a higher-level concept than status, considering factors like:
 * - Expiration proximity
 * - Financial impact (value of items)
 * - Operational urgency
 */

/**
 * Risk level values.
 * Ordered from lowest to highest risk.
 */
export const RiskLevel = {
    /** No action needed */
    NONE: 'none',
    /** Should be monitored */
    LOW: 'low',
    /** Requires attention within days */
    MEDIUM: 'medium',
    /** Immediate action required */
    HIGH: 'high',
    /** Critical - potential loss imminent */
    CRITICAL: 'critical',
} as const;

/**
 * Type representing possible risk level values.
 */
export type RiskLevelType = typeof RiskLevel[keyof typeof RiskLevel];

/**
 * Risk levels ordered from lowest to highest.
 */
export const RISK_LEVEL_ORDER: readonly RiskLevelType[] = [
    RiskLevel.NONE,
    RiskLevel.LOW,
    RiskLevel.MEDIUM,
    RiskLevel.HIGH,
    RiskLevel.CRITICAL,
] as const;

/**
 * Checks if a value is a valid RiskLevel.
 */
export function isRiskLevel(value: unknown): value is RiskLevelType {
    return (
        typeof value === 'string' &&
        Object.values(RiskLevel).includes(value as RiskLevelType)
    );
}

/**
 * Returns the numeric severity of a risk level (0 = none, 4 = critical).
 */
export function getRiskSeverity(level: RiskLevelType): number {
    return RISK_LEVEL_ORDER.indexOf(level);
}

/**
 * Compares two risk levels. Returns negative if a is lower risk than b.
 */
export function compareRisk(a: RiskLevelType, b: RiskLevelType): number {
    return getRiskSeverity(a) - getRiskSeverity(b);
}

/**
 * Returns the highest risk level from a list.
 */
export function highestRisk(levels: RiskLevelType[]): RiskLevelType {
    if (levels.length === 0) return RiskLevel.NONE;
    return levels.reduce((highest, current) =>
        compareRisk(current, highest) > 0 ? current : highest
    );
}

/**
 * Checks if a risk level requires immediate action.
 */
export function requiresImmediateAction(level: RiskLevelType): boolean {
    return level === RiskLevel.HIGH || level === RiskLevel.CRITICAL;
}

/**
 * Checks if a risk level requires any attention.
 */
export function requiresAttention(level: RiskLevelType): boolean {
    return level !== RiskLevel.NONE && level !== RiskLevel.LOW;
}
