// Product status value object
export enum ProductStatus {
  SAFE = 'safe',
  WARNING = 'warning',
  DANGER = 'danger',
  EXPIRED = 'expired',
}

// Type alias for compatibility with existing code
export type ProductStatusType = 'safe' | 'warning' | 'danger' | 'expired';
