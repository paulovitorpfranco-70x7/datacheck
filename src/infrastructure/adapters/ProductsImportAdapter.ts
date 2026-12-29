/**
 * ProductsImportAdapter
 *
 * Infrastructure Layer adapter for product import.
 * This adapter handles file uploads using native fetch with FormData,
 * isolated from the shared HttpClient to avoid polluting the global contract.
 */

import type { ProductsImportPort, ImportProductsResult } from '../../application/ports/ProductsImportPort';

export class ProductsImportAdapter implements ProductsImportPort {
    constructor(
        private readonly baseUrl: string,
        private readonly getToken: () => string | null
    ) { }

    async importFromFile(file: File): Promise<ImportProductsResult> {
        const formData = new FormData();
        formData.append('file', file);

        const token = this.getToken();
        const headers: HeadersInit = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${this.baseUrl}/products/import`, {
            method: 'POST',
            body: formData,
            headers,
        });

        if (!response.ok) {
            return {
                success: false,
                message: `Erro HTTP ${response.status}: ${response.statusText}`,
                imported: 0,
                errors: [`Servidor retornou status ${response.status}`],
            };
        }

        const data = await response.json();
        return data as ImportProductsResult;
    }

    async importBatch(products: any[]): Promise<ImportProductsResult> {
        const token = this.getToken();
        const headers: HeadersInit = {
            'Content-Type': 'application/json',
        };
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const response = await fetch(`${this.baseUrl}/products/import-batch`, {
            method: 'POST',
            body: JSON.stringify(products),
            headers,
        });

        if (!response.ok) {
            return {
                success: false,
                message: `Erro HTTP ${response.status}: ${response.statusText}`,
                imported: 0,
                errors: [`Servidor retornou status ${response.status}`],
            };
        }

        const data = await response.json();
        return data as ImportProductsResult;
    }
}
