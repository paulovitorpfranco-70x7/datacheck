/**
 * GetStockOverview Use Case
 *
 * Application Layer - Returns all stock items for overview display.
 */

import type { StockItemVM } from '../view-models/StockItemVM';
import type { StockApplicationService } from '../services/StockApplicationService';
import type { StockReadPort } from '../ports/StockReadPort';

export class GetStockOverview {
    constructor(
        private readonly stockService: StockApplicationService,
        private readonly stockReadPort: StockReadPort
    ) { }

    async execute(): Promise<StockItemVM[]> {
        const entities = await this.stockReadPort.findAll();
        const referenceDate = new Date();
        return this.stockService.buildStockItemVMs(entities, referenceDate);
    }
}
