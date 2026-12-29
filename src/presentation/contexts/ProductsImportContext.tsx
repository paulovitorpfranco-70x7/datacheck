/**
 * ProductsImportContext
 *
 * Presentation Layer context for product import functionality.
 * Follows the same composition pattern as StockContext.
 */

import { createContext, useContext, ReactNode, useMemo } from 'react';
import type { ProductsImportPort } from '@/application/ports/ProductsImportPort';
import { ProductsImportAdapter } from '@/infrastructure/adapters/ProductsImportAdapter';

const ProductsImportContext = createContext<ProductsImportPort | undefined>(undefined);

interface ProductsImportProviderProps {
    baseUrl: string;
    getToken: () => string | null;
    children: ReactNode;
}

export function ProductsImportProvider({
    baseUrl,
    getToken,
    children,
}: ProductsImportProviderProps) {
    const adapter: ProductsImportPort = useMemo(() => {
        return new ProductsImportAdapter(baseUrl, getToken);
    }, [baseUrl, getToken]);

    return (
        <ProductsImportContext.Provider value={adapter}>
            {children}
        </ProductsImportContext.Provider>
    );
}

export function useProductsImport(): ProductsImportPort {
    const context = useContext(ProductsImportContext);
    if (context === undefined) {
        throw new Error('useProductsImport must be used within a ProductsImportProvider');
    }
    return context;
}
