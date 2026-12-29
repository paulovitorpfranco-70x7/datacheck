/**
 * ProductsImportContext
 *
 * Presentation Layer context for product import functionality.
 */

import { createContext, useContext, ReactNode, useMemo } from 'react';
import type { ProductsImportPort } from '@/application/ports/ProductsImportPort';
import type { HttpClient } from '@/infrastructure/http/HttpClient';
import { ProductsImportAdapter } from '@/infrastructure/adapters/ProductsImportAdapter';

const ProductsImportContext = createContext<ProductsImportPort | undefined>(undefined);

interface ProductsImportProviderProps {
    httpClient: HttpClient;
    children: ReactNode;
}

export function ProductsImportProvider({
    httpClient,
    children,
}: ProductsImportProviderProps) {
    const adapter: ProductsImportPort = useMemo(() => {
        return new ProductsImportAdapter(httpClient);
    }, [httpClient]);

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
