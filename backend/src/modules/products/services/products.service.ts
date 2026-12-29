import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { CreateProductDto, StockCurve, UpdateProductDto } from '../dto/product.dto';
import { Product } from '../entities/product.entity';

interface ListFilters {
    curve?: StockCurve;
    search?: string;
    page: number;
    limit: number;
}

/**
 * Catálogo de produtos. Toda consulta filtra pela empresa.
 */
@Injectable()
export class ProductsService {
    constructor(
        @InjectRepository(Product)
        private readonly products: Repository<Product>,
    ) { }

    async list(tenantId: string, { curve, search, page, limit }: ListFilters) {
        const base = { tenantId, ...(curve ? { stockCurve: curve } : {}) };
        const pattern = search ? ILike(`%${search}%`) : undefined;

        const [data, total] = await this.products.findAndCount({
            where: pattern ? [{ ...base, description: pattern }, { ...base, ean: pattern }] : base,
            order: { description: 'ASC' },
            skip: (page - 1) * limit,
            take: limit,
        });

        return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
    }

    async getStats(tenantId: string) {
        const [A, B, C] = await Promise.all(
            (['A', 'B', 'C'] as const).map((stockCurve) => this.products.countBy({ tenantId, stockCurve })),
        ) as [number, number, number];

        return { total: A + B + C, byCurve: { A, B, C } };
    }

    findByEan(tenantId: string, ean: string): Promise<Product | null> {
        return this.products.findOneBy({ tenantId, ean });
    }

    async create(tenantId: string, dto: CreateProductDto): Promise<Product> {
        await this.assertEanIsFree(tenantId, dto.ean);

        return this.products.save(this.products.create({
            tenantId,
            ean: dto.ean,
            description: dto.description,
            averageCost: dto.averageCost ?? 0,
            stockCurve: dto.stockCurve ?? 'C',
            unitsPerPackage: dto.unitsPerPackage ?? null,
        }));
    }

    async update(tenantId: string, id: string, dto: UpdateProductDto): Promise<Product> {
        const product = await this.findOne(tenantId, id);

        if (dto.ean && dto.ean !== product.ean) {
            await this.assertEanIsFree(tenantId, dto.ean);
        }

        return this.products.save(this.products.merge(product, dto));
    }

    async remove(tenantId: string, id: string): Promise<void> {
        const product = await this.findOne(tenantId, id);
        await this.products.softRemove(product);
    }

    private async findOne(tenantId: string, id: string): Promise<Product> {
        const product = await this.products.findOneBy({ tenantId, id });
        if (!product) {
            throw new NotFoundException('Produto não encontrado');
        }
        return product;
    }

    private async assertEanIsFree(tenantId: string, ean: string): Promise<void> {
        // Inclui os removidos: o EAN continua ocupado no banco
        if (await this.products.exists({ where: { tenantId, ean }, withDeleted: true })) {
            throw new ConflictException('Já existe um produto com este código de barras');
        }
    }
}
