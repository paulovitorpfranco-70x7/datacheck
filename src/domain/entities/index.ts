// Barrel export for domain entities

// Legacy interfaces (for backward compatibility)
export * from './Product';
export * from './ProductCatalog';
export * from './Employee';
export * from './User';
export * from './Batch';

// Rich domain entities (Clean Architecture)
export { ProductCatalogItem } from './ProductCatalogItem';
export { StockItem } from './StockItem';
