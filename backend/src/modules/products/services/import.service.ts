import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StockCurve } from '../dto/product.dto';
import { Product } from '../entities/product.entity';

const MAX_ROWS = 200;

interface ImportResult {
    success: boolean;
    imported: number;
    errors: string[];
}

type Row = Record<string, unknown>;

/** Nomes de coluna aceitos na planilha */
const COLUMNS = {
    ean: ['Código Barras', 'Codigo Barras', 'EAN', 'ean'],
    description: ['Descrição', 'Descricao', 'description'],
    averageCost: ['Custo Médio Unit.', 'Custo Médio Unitário', 'Custo', 'averageCost'],
    stockCurve: ['curva', 'Curva', 'Curva de estoque', 'stockCurve'],
};

@Injectable()
export class ImportService {
    private readonly logger = new Logger(ImportService.name);

    constructor(
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
    ) { }

    /**
     * Cria ou atualiza produtos pelo EAN. Uma linha com erro não impede as outras.
     */
    async importRows(tenantId: string, rows: Row[]): Promise<ImportResult> {
        if (rows.length === 0 || rows.length > MAX_ROWS) {
            throw new BadRequestException(`Envie de 1 a ${MAX_ROWS} linhas por vez`);
        }

        const result: ImportResult = { success: true, imported: 0, errors: [] };

        for (const [index, row] of rows.entries()) {
            const line = index + 1;
            const ean = this.parseEan(this.pick(row, COLUMNS.ean));
            const description = String(this.pick(row, COLUMNS.description) ?? '').trim();

            if (!ean && !description) continue; // linha vazia

            const averageCost = this.parseCost(this.pick(row, COLUMNS.averageCost));

            if (!ean || !description || description.length > 255) {
                result.errors.push(`Linha ${line}: EAN ou descrição inválidos`);
                continue;
            }
            if (averageCost === null) {
                result.errors.push(`Linha ${line}: custo inválido`);
                continue;
            }

            try {
                const existing = await this.productRepository.findOne({ where: { tenantId, ean }, withDeleted: true });
                await this.productRepository.save({
                    ...(existing ?? { tenantId, ean }),
                    description,
                    averageCost,
                    stockCurve: this.parseCurve(this.pick(row, COLUMNS.stockCurve)),
                    deletedAt: null,
                } as unknown as Product);
                result.imported++;
            } catch (error) {
                this.logger.error(`Falha ao importar a linha ${line}`, error instanceof Error ? error.stack : undefined);
                result.errors.push(`Linha ${line}: não foi possível salvar`);
            }
        }

        result.success = result.errors.length === 0;
        return result;
    }

    private pick(row: Row, names: string[]): unknown {
        return names.map((name) => row[name]).find((value) => value !== undefined && value !== null && value !== '');
    }

    private parseEan(value: unknown): string | null {
        const digits = String(value ?? '').replace(/\D/g, '');
        return digits.length >= 8 && digits.length <= 13 ? digits : null;
    }

    /** Custo vazio vira zero; texto que não é número é erro. Aceita "1.234,56". */
    private parseCost(value: unknown): number | null {
        if (value === undefined) return 0;
        if (typeof value === 'number') return value >= 0 ? value : null;

        const text = String(value).trim();
        const cost = Number(text.includes(',') ? text.replace(/\./g, '').replace(',', '.') : text);
        return Number.isFinite(cost) && cost >= 0 ? cost : null;
    }

    /** Sem classificação, o produto entra na curva C, a de menor giro. */
    private parseCurve(value: unknown): StockCurve {
        const curve = String(value ?? '').trim().toUpperCase();
        return curve === 'A' || curve === 'B' ? curve : 'C';
    }
}
