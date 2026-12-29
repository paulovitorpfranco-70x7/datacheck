/**
 * Domain Services
 * Pure domain services for operations that span multiple entities.
 */

// Legacy expiration service (for backward compatibility)
export { ExpirationService } from './ExpirationService';

// Stock Classification Service
export {
    type StockByStatus,
    type StockByRisk,
    type PrioritizedStockItem,
    classifyStockItem,
    classifyStockItems,
    groupByStatus,
    groupByRisk,
    sortByPriority,
    getUrgentItems,
    getItemsRequiringAction,
    getItemsToWithdraw,
    filterByStatus,
    findByEAN,
    findByProductId,
} from './StockClassificationService';

// Stock Aggregation Service
export {
    type StatusDistribution,
    type RiskDistribution,
    type StockStatistics,
    calculateStatusDistribution,
    calculateRiskDistribution,
    calculateTotalQuantity,
    calculateAverageDaysRemaining,
    findOldestExpiration,
    findNewestExpiration,
    countItemsRequiringAction,
    countExpiredOrCritical,
    calculateStockStatistics,
    generateDashboardSummary,
    calculateQuantityByStatus,
} from './StockAggregationService';
