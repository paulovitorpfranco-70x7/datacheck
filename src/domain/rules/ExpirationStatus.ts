/**
 * ExpirationStatus
 * Represents the expiration status of a product/batch.
 * 
 * This is a pure domain type that categorizes items by their proximity
 * to expiration date.
 */

/**
 * Expiration status values.
 * Ordered from best (SAFE) to worst (EXPIRED).
 */
export const ExpirationStatus = {
    /** Product is well within shelf life (typically > 120 days) */
    SAFE: 'safe',
    /** Product needs attention soon (typically 46-119 days) */
    WARNING: 'warning',
    /** Product should be prioritized for sale/withdrawal (typically 30-45 days) */
    DANGER: 'danger',
    /** Product is expired or very close to expiration (< 30 days) */
    EXPIRED: 'expired',
} as const;

/**
 * Type representing possible expiration status values.
 */
export type ExpirationStatusType = typeof ExpirationStatus[keyof typeof ExpirationStatus];

/**
 * All possible status values as an array (ordered from best to worst).
 */
export const EXPIRATION_STATUS_ORDER: readonly ExpirationStatusType[] = [
    ExpirationStatus.SAFE,
    ExpirationStatus.WARNING,
    ExpirationStatus.DANGER,
    ExpirationStatus.EXPIRED,
] as const;

/**
 * Checks if a value is a valid ExpirationStatus.
 */
export function isExpirationStatus(value: unknown): value is ExpirationStatusType {
    return (
        typeof value === 'string' &&
        Object.values(ExpirationStatus).includes(value as ExpirationStatusType)
    );
}

/**
 * Returns the numeric severity of a status (0 = best, 3 = worst).
 */
export function getStatusSeverity(status: ExpirationStatusType): number {
    return EXPIRATION_STATUS_ORDER.indexOf(status);
}

/**
 * Compares two statuses. Returns negative if a is better than b.
 */
export function compareStatus(a: ExpirationStatusType, b: ExpirationStatusType): number {
    return getStatusSeverity(a) - getStatusSeverity(b);
}

/**
 * Returns the worst (most severe) status from a list.
 */
export function worstStatus(statuses: ExpirationStatusType[]): ExpirationStatusType {
    if (statuses.length === 0) return ExpirationStatus.SAFE;
    return statuses.reduce((worst, current) =>
        compareStatus(current, worst) > 0 ? current : worst
    );
}
