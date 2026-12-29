/**
 * StockItemVM
 *
 * Application Layer - View Model for stock item display.
 * Contains only primitive types for UI consumption.
 * Does not expose domain entities or business logic.
 */

export interface StockItemVM {
    readonly id: string;
    readonly productName: string;
    readonly ean: string;
    readonly batch: string;
    readonly quantity: number;
    readonly expirationDate: string;
    readonly status: string;
    readonly riskLevel: string;
}
