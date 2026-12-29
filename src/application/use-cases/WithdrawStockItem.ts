/**
 * WithdrawStockItem Use Case
 *
 * Application Layer - Withdraws quantity from a stock item.
 */

import type { StockApplicationService, WithdrawStockCommand } from '../services/StockApplicationService';
import type { StockWritePort } from '../ports/StockWritePort';

export class WithdrawStockItem {
    constructor(
        private readonly stockService: StockApplicationService,
        private readonly stockWritePort: StockWritePort
    ) { }

    async execute(
        stockItemId: string,
        quantity: number,
        reason: string = 'Manual withdrawal',
        withdrawnBy: string = 'System'
    ): Promise<void> {
        // Build command
        const command: WithdrawStockCommand = {
            stockItemId,
            quantity,
            reason,
            withdrawnBy,
        };

        // Validate via application service (throws on invalid)
        this.stockService.validateWithdrawCommand(command);

        // Execute withdrawal
        await this.stockWritePort.withdraw(
            command.stockItemId,
            command.quantity,
            command.reason,
            command.withdrawnBy
        );
    }
}
