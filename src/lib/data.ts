// Mock data types and helpers for the DataCheck app
// Types are now imported from domain layer following Clean Architecture
import type { Product } from '@/domain/entities/Product';
import type { ProductCatalog } from '@/domain/entities/ProductCatalog';
import type { Employee } from '@/domain/entities/Employee';

// Re-export types for backward compatibility
export type { Product, ProductCatalog, Employee };


// Product catalog database - preloaded products
export const productCatalog: ProductCatalog[] = [
  { ean: '7891234567890', description: 'Paracetamol 750mg 20cp', price: 12.90 },
  { ean: '7891234567891', description: 'Dipirona Sódica 500mg 10cp', price: 8.50 },
  { ean: '7891234567892', description: 'Ibuprofeno 600mg 20cp', price: 15.90 },
  { ean: '7891234567893', description: 'Amoxicilina 500mg 21cp', price: 32.00 },
  { ean: '7891234567894', description: 'Omeprazol 20mg 28cp', price: 28.90 },
  { ean: '7891234567895', description: 'Losartana 50mg 30cp', price: 19.90 },
  { ean: '7891234567896', description: 'Metformina 850mg 30cp', price: 14.50 },
  { ean: '7891234567897', description: 'Atenolol 25mg 30cp', price: 11.90 },
  { ean: '7891234567898', description: 'Sinvastatina 20mg 30cp', price: 22.50 },
  { ean: '7891234567899', description: 'Fluoxetina 20mg 30cp', price: 35.90 },
  { ean: '7891234567900', description: 'Rivotril 2mg 30cp', price: 18.90 },
  { ean: '7891234567901', description: 'Viagra 50mg 4cp', price: 89.90 },
  { ean: '7891000000001', description: 'Dorflex 36cp', price: 24.90 },
  { ean: '7891000000002', description: 'Neosaldina 30 drágeas', price: 21.50 },
  { ean: '7891000000003', description: 'Buscopan Composto 20cp', price: 19.90 },
];

export const findProductByEan = (ean: string): ProductCatalog | undefined => {
  return productCatalog.find(p => p.ean === ean);
};

// Import business logic from domain services
import { ExpirationService } from '@/domain/services/ExpirationService';

// Re-export for backward compatibility
export const calculateStatus = ExpirationService.calculateStatus;
export const calculateDaysRemaining = ExpirationService.calculateDaysRemaining;

export const statusLabels: Record<Product['status'], string> = {
  safe: 'Dentro do prazo',
  warning: 'Atenção',
  danger: 'Retirar',
  expired: 'Vencido',
};

export const statusColors: Record<Product['status'], string> = {
  safe: 'badge-safe',
  warning: 'badge-warning',
  danger: 'badge-danger',
  expired: 'badge-expired',
};

export const rowColors: Record<Product['status'], string> = {
  safe: 'row-safe',
  warning: 'row-warning',
  danger: 'row-danger',
  expired: 'row-expired',
};

// Mock products data
export const mockProducts: Product[] = [
  { id: '1', ean: '7891234567890', description: 'Paracetamol 750mg 20cp', quantity: 45, expirationDate: new Date('2025-08-15'), daysRemaining: 248, status: 'safe' },
  { id: '2', ean: '7891234567891', description: 'Dipirona Sódica 500mg 10cp', quantity: 32, expirationDate: new Date('2025-04-20'), daysRemaining: 131, status: 'safe' },
  { id: '3', ean: '7891234567892', description: 'Ibuprofeno 600mg 20cp', quantity: 18, expirationDate: new Date('2025-03-10'), daysRemaining: 90, status: 'warning' },
  { id: '4', ean: '7891234567893', description: 'Amoxicilina 500mg 21cp', quantity: 8, expirationDate: new Date('2025-02-15'), daysRemaining: 67, status: 'warning' },
  { id: '5', ean: '7891234567894', description: 'Omeprazol 20mg 28cp', quantity: 5, expirationDate: new Date('2025-01-20'), daysRemaining: 41, status: 'danger' },
  { id: '6', ean: '7891234567895', description: 'Losartana 50mg 30cp', quantity: 12, expirationDate: new Date('2025-01-15'), daysRemaining: 36, status: 'danger' },
  { id: '7', ean: '7891234567896', description: 'Metformina 850mg 30cp', quantity: 3, expirationDate: new Date('2025-01-05'), daysRemaining: 26, status: 'expired' },
  { id: '8', ean: '7891234567897', description: 'Atenolol 25mg 30cp', quantity: 6, expirationDate: new Date('2024-12-28'), daysRemaining: 18, status: 'expired' },
  { id: '9', ean: '7891234567898', description: 'Sinvastatina 20mg 30cp', quantity: 22, expirationDate: new Date('2025-06-30'), daysRemaining: 202, status: 'safe' },
  { id: '10', ean: '7891234567899', description: 'Fluoxetina 20mg 30cp', quantity: 15, expirationDate: new Date('2025-05-12'), daysRemaining: 153, status: 'safe' },
  { id: '11', ean: '7891234567900', description: 'Rivotril 2mg 30cp', quantity: 7, expirationDate: new Date('2025-02-28'), daysRemaining: 80, status: 'warning' },
  { id: '12', ean: '7891234567901', description: 'Viagra 50mg 4cp', quantity: 4, expirationDate: new Date('2025-01-08'), daysRemaining: 29, status: 'expired' },
];

export const mockEmployees: Employee[] = [
  { id: '1', name: 'Ana Silva', role: 'employee', productsCheckedToday: 28, productsCheckedWeek: 145 },
  { id: '2', name: 'Carlos Santos', role: 'employee', productsCheckedToday: 35, productsCheckedWeek: 178 },
  { id: '3', name: 'Maria Oliveira', role: 'employee', productsCheckedToday: 22, productsCheckedWeek: 112 },
  { id: '4', name: 'João Pereira', role: 'manager', productsCheckedToday: 15, productsCheckedWeek: 89 },
];

export const getProductsByStatus = (products: Product[]) => {
  return {
    safe: products.filter(p => p.status === 'safe'),
    warning: products.filter(p => p.status === 'warning'),
    danger: products.filter(p => p.status === 'danger'),
    expired: products.filter(p => p.status === 'expired'),
  };
};

export const getUrgentProducts = (products: Product[], limit = 5) => {
  return [...products]
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
    .slice(0, limit);
};
