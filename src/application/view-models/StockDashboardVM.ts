/**
 * StockDashboardVM
 *
 * Application Layer - View Model for dashboard display.
 * Contains only primitive types for UI consumption.
 * Does not expose domain entities or business logic.
 */

import type { StockSummaryVM } from './StockSummaryVM';

export interface StockDashboardVM {
    readonly totalItems: number;
    readonly totalQuantity: number;
    readonly summaries: StockSummaryVM[];
}
