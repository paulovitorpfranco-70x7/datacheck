import { useState, useEffect } from 'react';
import { api } from '@/infrastructure/http/api';

export interface FoundProduct {
    ean: string;
    description: string;
    price: number;
    id?: string;
}

export type LookupStatus = 'idle' | 'found' | 'not-found' | 'loading';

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
                const response = await api.request<{ found: boolean; product?: { ean: string; description: string; averageCost: number; id: string } }>({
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
                    markNotFound();
                }
            } catch (error) {
                markNotFound();
            }
        };

        const markNotFound = () => {
            setFoundProduct(null);
            setLookupStatus('not-found');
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
