/**
 * GetUrgentStock Use Case
 *
 * Application Layer - Returns urgent stock items (danger/expired status).
 */

import type { StockItemVM } from '../view-models/StockItemVM';
import type { StockApplicationService } from '../services/StockApplicationService';
import type { StockReadPort } from '../ports/StockReadPort';

export class GetUrgentStock {
    constructor(
        private readonly stockService: StockApplicationService,
        private readonly stockReadPort: StockReadPort
    ) { }

    async execute(): Promise<StockItemVM[]> {
        const entities = await this.stockReadPort.findUrgent();
        const referenceDate = new Date();
        return this.stockService.buildStockItemVMs(entities, referenceDate);
    }
}
