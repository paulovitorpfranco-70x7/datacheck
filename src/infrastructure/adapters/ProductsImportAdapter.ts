/**
 * ProductsImportAdapter
 *
 * Infrastructure Layer adapter for product import.
 * The spreadsheet is read in the browser; the API receives only its rows.
 */

import type { ProductsImportPort, ImportProductsResult, SpreadsheetRow } from '../../application/ports/ProductsImportPort';
import type { HttpClient } from '../http/HttpClient';
import { errorMessage } from '../http/HttpError';

export class ProductsImportAdapter implements ProductsImportPort {
    constructor(private readonly httpClient: HttpClient) { }

    async importBatch(rows: SpreadsheetRow[]): Promise<ImportProductsResult> {
        try {
            const response = await this.httpClient.request<ImportProductsResult>({
                method: 'POST',
                url: '/products/import-batch',
                body: rows,
            });
            return response.data;
        } catch (error) {
            const message = errorMessage(error, 'Não foi possível enviar estas linhas');
            return { success: false, message, imported: 0, errors: [message] };
        }
    }
}
