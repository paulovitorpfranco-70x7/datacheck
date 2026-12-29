/**
 * GetStockDashboardSummary Use Case
 *
 * Application Layer - Returns dashboard summary with aggregated data.
 */

import type { StockDashboardVM } from '../view-models/StockDashboardVM';
import type { StockApplicationService } from '../services/StockApplicationService';
import type { StockReadPort } from '../ports/StockReadPort';

export class GetStockDashboardSummary {
    constructor(
        private readonly stockService: StockApplicationService,
        private readonly stockReadPort: StockReadPort
    ) { }

    async execute(): Promise<StockDashboardVM> {
        const entities = await this.stockReadPort.findAll();
        const referenceDate = new Date();
        return this.stockService.buildDashboardVM(entities, referenceDate);
    }
}
