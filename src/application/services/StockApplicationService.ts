/**
 * StockApplicationService
 *
 * Application Layer - Service for stock-related operations.
 * Orchestrates domain entities and services, maps to View Models.
 * Does not contain business logic - delegates to domain layer.
 */

import { StockItem } from '../../domain/entities/StockItem';
import {
    calculateExpirationStatus,
    calculateRiskFromDays,
} from '../../domain/rules';
import {
    calculateStatusDistribution,
    calculateTotalQuantity,
    calculateQuantityByStatus,
} from '../../domain/services';

import type { StockItemVM } from '../view-models/StockItemVM';
import type { StockSummaryVM } from '../view-models/StockSummaryVM';
import type { StockDashboardVM } from '../view-models/StockDashboardVM';

/**
 * Command for stock withdrawal operations.
 */
export interface WithdrawStockCommand {
    readonly stockItemId: string;
    readonly quantity: number;
    readonly reason: string;
    readonly withdrawnBy: string;
}

/**
 * StockApplicationService
 *
 * Responsibilities:
 * - Map domain entities to View Models
 * - Aggregate data for dashboard
 * - Validate commands
 * - Orchestrate read/write operations
 */
export class StockApplicationService {
    /**
     * Builds a StockItemVM from a StockItem entity.
     * @param entity - The domain entity
     * @param referenceDate - The current date for status calculation
     */
    buildStockItemVM(entity: StockItem, referenceDate: Date): StockItemVM {
        const daysRemaining = entity.daysRemaining(referenceDate);
        const status = calculateExpirationStatus(daysRemaining);
        const riskLevel = calculateRiskFromDays(daysRemaining);

        return {
            id: entity.id.value,
            productName: entity.description,
            ean: entity.ean.value,
            batch: entity.lotCode?.value ?? '',
            quantity: entity.quantity.value,
            expirationDate: entity.expirationDate.toISOString(),
            status,
            riskLevel,
        };
    }

    /**
     * Builds StockItemVM array from entities.
     */
    buildStockItemVMs(entities: StockItem[], referenceDate: Date): StockItemVM[] {
        return entities.map((entity) => this.buildStockItemVM(entity, referenceDate));
    }

    /**
     * Builds StockSummaryVM from status and items.
     */
    buildStockSummaryVM(
        status: string,
        items: StockItem[],
    ): StockSummaryVM {
        const totalItems = items.length;
        const totalQuantity = items.reduce(
            (sum, item) => sum + item.quantity.value,
            0
        );

        return {
            status,
            totalItems,
            totalQuantity,
        };
    }

    /**
     * Builds StockSummaryVMs from entities grouped by status.
     */
    buildStockSummaryVMs(
        entities: StockItem[],
        referenceDate: Date
    ): StockSummaryVM[] {
        const distribution = calculateStatusDistribution(entities, referenceDate);
        const quantityByStatus = calculateQuantityByStatus(entities, referenceDate);
        const statuses = ['safe', 'warning', 'danger', 'expired'] as const;

        return statuses.map((status) => ({
            status,
            totalItems: distribution.counts[status],
            totalQuantity: quantityByStatus[status],
        }));
    }

    /**
     * Builds StockDashboardVM from entities.
     */
    buildDashboardVM(entities: StockItem[], referenceDate: Date): StockDashboardVM {
        const totalItems = entities.length;
        const totalQuantity = calculateTotalQuantity(entities);
        const summaries = this.buildStockSummaryVMs(entities, referenceDate);

        return {
            totalItems,
            totalQuantity,
            summaries,
        };
    }

    /**
     * Validates a withdraw stock command.
     * Throws ValidationError if invalid.
     */
    validateWithdrawCommand(command: WithdrawStockCommand): void {
        if (!command.stockItemId || command.stockItemId.trim() === '') {
            throw new Error('Stock item ID is required');
        }

        if (command.quantity <= 0) {
            throw new Error('Quantity must be greater than zero');
        }

        if (!command.reason || command.reason.trim() === '') {
            throw new Error('Reason is required');
        }

        if (!command.withdrawnBy || command.withdrawnBy.trim() === '') {
            throw new Error('Withdrawn by is required');
        }
    }
}
