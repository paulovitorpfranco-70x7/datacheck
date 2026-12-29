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

export interface ProductsImportPort {
    /**
     * Imports products from an Excel/ODS file.
     * @param file - File to be imported
     */
    importFromFile(file: File): Promise<ImportProductsResult>;

    /**
     * Imports a batch of products directly via JSON.
     * @param products - Array of product objects
     */
    importBatch(products: any[]): Promise<ImportProductsResult>;
}
