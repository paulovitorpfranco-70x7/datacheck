/**
 * GetStockByStatus Use Case
 *
 * Application Layer - Returns stock items filtered by status.
 */

import type { StockItemVM } from '../view-models/StockItemVM';
import type { StockApplicationService } from '../services/StockApplicationService';
import type { StockReadPort } from '../ports/StockReadPort';

export class GetStockByStatus {
    constructor(
        private readonly stockService: StockApplicationService,
        private readonly stockReadPort: StockReadPort
    ) { }

    async execute(status: string): Promise<StockItemVM[]> {
        // Validate input
        const validStatuses = ['safe', 'warning', 'danger', 'expired'];
        if (!status || !validStatuses.includes(status)) {
            throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
        }

        const entities = await this.stockReadPort.findByStatus(status);
        const referenceDate = new Date();
        return this.stockService.buildStockItemVMs(entities, referenceDate);
    }
}
