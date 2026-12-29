/**
 * ProductsImportPort
 *
 * Application Layer - Port interface for importing products.
 * This is a dedicated port for the file import use case only.
 */

export interface ImportProductsResult {
    success: boolean;
    message: string;
    imported: number;
    errors: string[];
}

/** Uma linha da planilha: título da coluna e valor da célula. */
export type SpreadsheetRow = Record<string, unknown>;

export interface ProductsImportPort {
    /**
     * Imports a batch of products directly via JSON.
     * @param rows - Spreadsheet rows, as read in the browser
     */
    importBatch(rows: SpreadsheetRow[]): Promise<ImportProductsResult>;
}
