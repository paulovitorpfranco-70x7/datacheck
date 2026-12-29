import type { ProductStatusType } from '../value-objects/ProductStatus';

/**
 * ExpirationService - Domain service for expiration date calculations
 * Contains pure business logic for product expiration management
 */
export class ExpirationService {
    /**
     * Calculate the number of days remaining until expiration
     * @param expirationDate - The expiration date of the product
     * @returns Number of days remaining (negative if expired)
     */
    static calculateDaysRemaining(expirationDate: Date): number {
        const today = new Date();
        const diffTime = expirationDate.getTime() - today.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    /**
     * Calculate product status based on days remaining
     * Business rules:
     * - >= 120 days: SAFE (green)
     * - >= 46 days: WARNING (yellow)
     * - >= 30 days: DANGER (red)
     * - < 30 days: EXPIRED (black)
     * 
     * @param daysRemaining - Number of days until expiration
     * @returns Product status
     */
    static calculateStatus(daysRemaining: number): ProductStatusType {
        if (daysRemaining >= 120) return 'safe';
        if (daysRemaining >= 46) return 'warning';
        if (daysRemaining >= 30) return 'danger';
        return 'expired';
    }

    /**
     * Calculate both days remaining and status in one call
     * @param expirationDate - The expiration date of the product
     * @returns Object with daysRemaining and status
     */
    static calculateExpirationInfo(expirationDate: Date): {
        daysRemaining: number;
        status: ProductStatusType;
    } {
        const daysRemaining = this.calculateDaysRemaining(expirationDate);
        const status = this.calculateStatus(daysRemaining);
        return { daysRemaining, status };
    }
}
