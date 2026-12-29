/**
 * StockSummaryVM
 *
 * Application Layer - View Model for stock summary by status.
 * Contains only primitive types for UI consumption.
 * Does not expose domain entities or business logic.
 */

export interface StockSummaryVM {
    readonly status: string;
    readonly totalItems: number;
    readonly totalQuantity: number;
}
