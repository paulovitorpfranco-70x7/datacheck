import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as XLSX from 'xlsx';
import { Product } from '../entities/product.entity';

interface ImportResult {
    success: boolean;
    imported: number;
    errors: string[];
    details: Array<{
        row: number;
        ean: string;
        error?: string;
    }>;
}

@Injectable()
export class ImportService {
    private readonly logger = new Logger(ImportService.name);

    constructor(
        @InjectRepository(Product)
        private productRepository: Repository<Product>,
    ) { }

    async importBatch(data: any[]): Promise<ImportResult> {
        this.logger.log(`Processing batch of ${data.length} items`);
        const result: ImportResult = {
            success: true,
            imported: 0,
            errors: [],
            details: [],
        };

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const rowNumber = i + 1; // Relativo ao lote

            await this.processRow(row, rowNumber, result);
        }

        result.success = result.errors.length === 0;
        return result;
    }

    async importFromExcel(file: { buffer: Buffer; originalname: string; mimetype: string; size: number }): Promise<ImportResult> {
        this.logger.log('Starting import from Excel');
        const result: ImportResult = {
            success: true,
            imported: 0,
            errors: [],
            details: [],
        };

        try {
            // Ler arquivo Excel
            this.logger.log('Reading workbook...');
            const workbook = XLSX.read(file.buffer, { type: 'buffer' });
            const sheetName = workbook.SheetNames[0];

            if (!sheetName) {
                this.logger.error('Workbook has no sheets');
                throw new Error('Planilha vazia ou sem abas');
            }

            this.logger.log(`Reading sheet: ${sheetName}`);
            const worksheet = workbook.Sheets[sheetName];

            if (!worksheet) {
                this.logger.error('Could not read worksheet');
                throw new Error('Não foi possível ler a planilha');
            }

            // Converter para JSON
            const data = XLSX.utils.sheet_to_json(worksheet);
            this.logger.log(`Parsed ${data.length} rows`);

            for (let i = 0; i < data.length; i++) {
                const row: any = data[i];
                const rowNumber = i + 2; // +2 porque linha 1 é cabeçalho
                await this.processRow(row, rowNumber, result);
            }

            result.success = result.errors.length === 0;
            this.logger.log(`Import finished. Imported: ${result.imported}, Errors: ${result.errors.length}`);
            return result;

        } catch (error) {
            this.logger.error('Import failed critically', error instanceof Error ? error.stack : error);
            throw error;
        }
    }

    private async processRow(row: any, rowNumber: number, result: ImportResult) {
        try {
            // Validar campos obrigatórios
            const ean = this.normalizeEAN(row['Código Barras'] || row['EAN'] || row['ean'] || row['Codigo Barras']);
            const description = row['Descrição'] || row['Descricao'] || row['description'];
            const averageCost = this.parseNumber(row['Custo Médio Unit.'] || row['Custo Médio Unitário'] || row['Custo'] || row['averageCost']);
            const stockCurve = this.normalizeStockCurve(row['curva'] || row['Curva'] || row['Curva de estoque'] || row['stockCurve']);

            if (!ean || !description || averageCost === null || !stockCurve) {
                // Silently skip completely empty rows
                if (!ean && !description) return;

                this.logger.warn(`Missing required fields at row ${rowNumber}: ${JSON.stringify({ ean, description, averageCost, stockCurve })}`);
                result.errors.push(`Linha ${rowNumber}: Campos obrigatórios faltando (EAN ou Descrição)`);
                result.details.push({
                    row: rowNumber,
                    ean: ean || 'N/A',
                    error: 'Campos obrigatórios faltando',
                });
                return;
            }

            // Verificar se já existe
            let product = await this.productRepository.findOne({ where: { ean } });

            if (product) {
                // Atualizar
                product.description = description;
                product.averageCost = averageCost;
                product.stockCurve = stockCurve;
            } else {
                // Criar novo
                product = this.productRepository.create({
                    ean,
                    description,
                    averageCost,
                    stockCurve,
                });
            }

            await this.productRepository.save(product);
            result.imported++;
            result.details.push({
                row: rowNumber,
                ean,
            });

        } catch (rowError) {
            this.logger.error(`Error processing row ${rowNumber}`, rowError instanceof Error ? rowError.stack : rowError);
            result.errors.push(`Linha ${rowNumber}: ${rowError instanceof Error ? rowError.message : 'Erro desconhecido'}`);
            result.details.push({
                row: rowNumber,
                ean: 'N/A',
                error: rowError instanceof Error ? rowError.message : 'Erro desconhecido',
            });
        }
    }

    private normalizeEAN(value: any): string | null {
        if (!value) return null;
        const ean = String(value).trim().replace(/[^0-9]/g, '');
        return ean.length > 0 ? ean : null;
    }

    private parseNumber(value: any): number | null {
        if (value === undefined || value === null || value === '') return 0; // Default zero para custo se vazio mas coluna presente

        if (typeof value === 'number') return value;

        const num = parseFloat(String(value).replace(',', '.'));
        return isNaN(num) ? null : num;
    }

    /**
     * Normalizes stock curve to A, B, or C.
     * 
     * DOMAIN RULE: If no curve is provided or an invalid value is given,
     * defaults to 'C' (lowest priority). This is standard pharmacy practice
     * where products without explicit curve classification are treated as
     * low-turnover items until proper classification is performed.
     */
    private normalizeStockCurve(value: any): 'A' | 'B' | 'C' | null {
        if (!value) return 'C'; // Domain rule: Default to curve C

        const curve = String(value).trim().toUpperCase();
        if (curve === 'A' || curve === 'B' || curve === 'C') return curve;

        return 'C'; // Domain rule: Invalid values fallback to curve C
    }
}
