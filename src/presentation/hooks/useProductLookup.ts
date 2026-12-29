import { useState, useEffect } from 'react';
import { FetchHttpClient } from '@/infrastructure/http/FetchHttpClient';
import { AuthenticatedHttpClient } from '@/infrastructure/http/AuthenticatedHttpClient';
import { findProductByEan } from '@/lib/data';

export interface FoundProduct {
    ean: string;
    description: string;
    price: number;
    id?: string;
}

export type LookupStatus = 'idle' | 'found' | 'not-found' | 'loading';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const httpClient = new AuthenticatedHttpClient(
    new FetchHttpClient(API_BASE_URL),
    () => localStorage.getItem('datacheck_token')
);

export function useProductLookup(ean: string) {
    const [foundProduct, setFoundProduct] = useState<FoundProduct | null>(null);
    const [lookupStatus, setLookupStatus] = useState<LookupStatus>('idle');

    useEffect(() => {
        const searchProduct = async () => {
            if (ean.length < 8) {
                setFoundProduct(null);
                setLookupStatus('idle');
                return;
            }

            setLookupStatus('loading');

            try {
                // Try backend first
                const response = await httpClient.request<{ found: boolean; product?: { ean: string; description: string; averageCost: number; id: string } }>({
                    method: 'GET',
                    url: `/products/${ean}`
                });
                const data = response.data;

                if (data.found && data.product) {
                    setFoundProduct({
                        ean: data.product.ean,
                        description: data.product.description,
                        price: data.product.averageCost,
                        id: data.product.id,
                    });
                    setLookupStatus('found');
                } else {
                    fallbackToLocal();
                }
            } catch (error) {
                fallbackToLocal();
            }
        };

        const fallbackToLocal = () => {
            const localProduct = findProductByEan(ean);
            if (localProduct) {
                setFoundProduct(localProduct);
                setLookupStatus('found');
            } else {
                setFoundProduct(null);
                setLookupStatus('not-found');
            }
        };

        const debounce = setTimeout(searchProduct, 300);
        return () => clearTimeout(debounce);
    }, [ean]);

    // Helper to manually set product (e.g. after manual registration)
    const setManualProduct = (product: FoundProduct) => {
        setFoundProduct(product);
        setLookupStatus('found');
    };

    return { foundProduct, lookupStatus, setManualProduct };
}
