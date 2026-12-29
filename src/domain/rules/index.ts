/**
 * Domain Rules
 * Pure business rules for expiration management and risk assessment.
 */

// Expiration Status
export {
    ExpirationStatus,
    type ExpirationStatusType,
    EXPIRATION_STATUS_ORDER,
    isExpirationStatus,
    getStatusSeverity,
    compareStatus,
    worstStatus,
} from './ExpirationStatus';

// Risk Level
export {
    RiskLevel,
    type RiskLevelType,
    RISK_LEVEL_ORDER,
    isRiskLevel,
    getRiskSeverity,
    compareRisk,
    highestRisk,
    requiresImmediateAction,
    requiresAttention,
} from './RiskLevel';

// Calculation Functions
export {
    type ExpirationThresholds,
    type RiskCalculationConfig,
    DEFAULT_THRESHOLDS,
    validateThresholds,
    calculateDaysRemaining,
    calculateExpirationStatus,
    calculateExpirationInfo,
    calculateRiskFromStatus,
    calculateRiskFromDays,
    calculateFullExpirationInfo,
    calculatePriorityScore,
    shouldWithdraw,
    calculateSellByDate,
} from './ExpirationCalculator';
