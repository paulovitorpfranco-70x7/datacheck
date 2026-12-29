import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Between, LessThan, MoreThan, QueryFailedError } from 'typeorm';
import { Batch } from '../entities/batch.entity';
import { IBatchRepository } from '../../../domain/repositories/IBatchRepository';
import { IProductRepository } from '../../../domain/repositories/IProductRepository';
import { PaginationDto } from '../../../shared/dto/pagination.dto';
import { TenantScope } from '../../../shared/tenant/require-tenant';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';

/** Código do PostgreSQL para violação de chave estrangeira */
const FOREIGN_KEY_VIOLATION = '23503';

/**
 * Batch Service
 *
 * Isolamento entre empresas e lojas:
 * - Todos os métodos recebem tenantId e storeId
 * - TODAS as queries filtram por tenant_id e store_id
 * - tenantId/storeId NUNCA vêm de DTO (apenas do TenantContext)
 * - Escrita força tenant/store do contexto
 * 
 * DÍVIDA TÉCNICA: separar em casos de uso, como já é feito no módulo de usuários
 */
@Injectable()
export class BatchService {
    constructor(
        @Inject('IBatchRepository')
        private batchRepository: IBatchRepository,
        @Inject('IProductRepository')
        private productRepository: IProductRepository,
    ) { }

    async create(
        tenantId: string,
        storeId: string,
        userId: string,
        data: {
            productId: string;
            quantity: number;
            expirationDate: Date;
            batchNumber?: string;
            isExternal?: boolean;
            arrivalDate?: Date;
            originStoreName?: string;
        }
    ) {
        // Verificar se produto existe (sem filtro de tenant - produtos são globais por enquanto)
        const product = await this.productRepository.findOne({ where: { id: data.productId } });
        if (!product) {
            throw new NotFoundException('Produto não encontrado');
        }

        // TRAVA: tenantId, storeId e userId vêm do contexto, NUNCA do DTO
        const batch = this.batchRepository.create({
            productId: data.productId,
            quantity: data.quantity,
            expirationDate: data.expirationDate,
            batchNumber: data.batchNumber || null,
            isExternal: data.isExternal ?? false,
            arrivalDate: data.arrivalDate || null,
            originStoreName: data.originStoreName || null,
            tenantId,  // Forçado do contexto
            storeId,   // Forçado do contexto
            createdByUserId: userId, // Isolamento por usuário
        });

        return this.batchRepository.save(batch);
    }

    async createByEan(
        tenantId: string,
        storeId: string,
        userId: string,
        data: {
            ean: string;
            quantity: number;
            expirationDate: Date;
            batchNumber?: string;
            isExternal?: boolean;
            arrivalDate?: Date;
            originStoreName?: string;
        }
    ) {
        // Buscar produto por EAN
        const product = await this.productRepository.findOne({ where: { ean: data.ean } });
        if (!product) {
            throw new NotFoundException('Produto não encontrado com este EAN');
        }

        // TRAVA: tenantId, storeId e userId forçados do contexto
        const batch = this.batchRepository.create({
            productId: product.id,
            quantity: data.quantity,
            expirationDate: data.expirationDate,
            batchNumber: data.batchNumber || null,
            isExternal: data.isExternal ?? false,
            arrivalDate: data.arrivalDate || null,
            originStoreName: data.originStoreName || null,
            tenantId,
            storeId,
            createdByUserId: userId, // Isolamento por usuário
        });

        const savedBatch = await this.batchRepository.save(batch);

        return {
            ...savedBatch,
            product,
        };
    }

    /**
     * TODO [FASE-4 | TECH-DEBT]:
     *
     * Implementar BatchCleanupJob quando houver volume significativo
     * de batches zerados (>10k registros).
     *
     * Estratégia prevista:
     * 1. Criar BatchCleanupService com @Cron
     * 2. Remover batches com quantity = 0
     * 3. Garantir ausência de withdrawals com status 'withdrawn'
     * 4. Adicionar métricas/alertas de monitoramento
     *
     * Decisão consciente para MVP v1.0.
     * Ref: docs/BATCH_CLEANUP.md
     */
    async findAll(
        tenantId: string,
        storeId: string | null,
        role: string,
        userId: string,
        filters?: {
            status?: 'safe' | 'warning' | 'danger' | 'expired';
            curve?: 'A' | 'B' | 'C';
            isExternal?: boolean;
        },
        pagination?: PaginationDto
    ) {
        const { page = 1, limit = 10 } = pagination || {};
        const skip = (page - 1) * limit;

        const query = this.batchRepository
            .createQueryBuilder('batch')
            .leftJoinAndSelect('batch.product', 'product')
            .leftJoin(
                'withdrawals',
                'withdrawal',
                'withdrawal.batchId = batch.id AND withdrawal.status = :returnedStatus AND withdrawal.tenant_id = :tenantId',
                { returnedStatus: 'returned', tenantId }
            )
            .addSelect('MAX(withdrawal.returnedDate)', 'lastReturnDate')
            .where('batch.tenant_id = :tenantId', { tenantId }) // Use column name for raw SQL/manual where
            .andWhere('batch.quantity > 0');

        if (storeId) {
            query.andWhere('batch.store_id = :storeId', { storeId });
        }

        if (role === 'employee') {
            query.andWhere('batch.created_by_user_id = :userId', { userId });
        }

        if (filters?.curve) {
            query.andWhere('product.stockCurve = :curve', { curve: filters.curve });
        }

        if (filters?.isExternal !== undefined) {
            query.andWhere('batch.isExternal = :isExternal', { isExternal: filters.isExternal });
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const in30Days = new Date(today);
        in30Days.setDate(today.getDate() + 30);

        const in90Days = new Date(today);
        in90Days.setDate(today.getDate() + 90);

        if (filters?.status) {
            switch (filters.status) {
                case 'expired':
                    query.andWhere('batch.expirationDate < :today', { today });
                    break;
                case 'danger':
                    query.andWhere('batch.expirationDate >= :today AND batch.expirationDate <= :in30Days', { today, in30Days });
                    break;
                case 'warning':
                    query.andWhere('batch.expirationDate > :in30Days AND batch.expirationDate <= :in90Days', { in30Days, in90Days });
                    break;
                case 'safe':
                    query.andWhere('batch.expirationDate > :in90Days', { in90Days });
                    break;
            }
        }

        query
            .groupBy('batch.id')
            .addGroupBy('product.id')
            .orderBy('batch.expirationDate', 'ASC')
            .skip(skip)
            .take(limit);

        const [batches, total] = await query.getManyAndCount();

        const mappedBatches = batches.map((batch: Batch) => {
            return {
                ...batch,
                daysRemaining: batch.getDaysRemaining(),
                status: batch.getStatus(),
                quantityAtRisk: batch.isAtRisk(),
            };
        });

        return {
            data: mappedBatches,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            }
        };
    }

    async getStats(
        tenantId: string,
        storeId: string | null,
        role: string,
        userId: string
    ) {
        const today = new Date();
        const in30Days = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
        const in90Days = new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000);

        const baseWhere: any = { tenantId, quantity: MoreThan(0) };
        if (storeId) {
            baseWhere.storeId = storeId;
        }
        if (role === 'employee') {
            baseWhere.createdByUserId = userId;
        }

        const [total, expired, danger, warning] = await Promise.all([
            this.batchRepository.count({ where: baseWhere }),
            this.batchRepository.count({ where: { ...baseWhere, expirationDate: LessThan(today) } }),
            this.batchRepository.count({ where: { ...baseWhere, expirationDate: Between(today, in30Days) } }),
            this.batchRepository.count({ where: { ...baseWhere, expirationDate: Between(in30Days, in90Days) } }),
        ]);

        return {
            total,
            byStatus: {
                expired,
                danger,
                warning,
                safe: total - expired - danger - warning,
            },
        };
    }

    async getStatsByCurve(
        tenantId: string,
        storeId: string | null,
        role: string,
        userId: string
    ) {
        const query = this.batchRepository
            .createQueryBuilder('batch')
            .leftJoin('batch.product', 'product')
            .select('product.stockCurve', 'curve') // Use actual property or column if needed
            .addSelect('COUNT(batch.id)', 'count')
            .where('batch.tenant_id = :tenantId', { tenantId })
            .andWhere('batch.quantity > 0')
            .groupBy('product.stockCurve');

        if (storeId) {
            query.andWhere('batch.store_id = :storeId', { storeId });
        }

        if (role === 'employee') {
            query.andWhere('batch.created_by_user_id = :userId', { userId });
        }

        const result = await query.getRawMany();

        const byCurve = { A: 0, B: 0, C: 0 };
        let total = 0;

        for (const row of result) {
            const curve = row.curve as 'A' | 'B' | 'C';
            const count = parseInt(row.count, 10);
            if (curve && byCurve[curve] !== undefined) {
                byCurve[curve] = count;
                total += count;
            }
        }

        return {
            total,
            byCurve,
        };
    }

    /**
     * Busca um lote dentro do alcance do usuário.
     *
     * Lote de outra empresa, de outra loja ou inexistente recebe a mesma
     * resposta, para não revelar que o registro existe.
     */
    async findOne(scope: TenantScope, id: string) {
        const batch = await this.batchRepository.findOne({
            where: {
                id,
                tenantId: scope.tenantId,
                ...(scope.storeId ? { storeId: scope.storeId } : {}),
                ...(scope.role === UserRole.EMPLOYEE ? { createdByUserId: scope.userId } : {}),
            },
            relations: ['product'],
        });

        if (!batch) {
            throw new NotFoundException('Lote não encontrado');
        }

        return batch;
    }

    async update(
        scope: TenantScope,
        id: string,
        data: {
            quantity?: number;
            expirationDate?: Date;
            batchNumber?: string;
        }
    ) {
        const batch = await this.findOne(scope, id);

        if (data.quantity !== undefined) batch.quantity = data.quantity;
        if (data.expirationDate) batch.expirationDate = data.expirationDate;
        if (data.batchNumber !== undefined) batch.batchNumber = data.batchNumber;

        return this.batchRepository.save(batch);
    }

    async delete(scope: TenantScope, id: string): Promise<void> {
        const batch = await this.findOne(scope, id);

        try {
            await this.batchRepository.remove(batch);
        } catch (error) {
            if (error instanceof QueryFailedError && error.driverError?.code === FOREIGN_KEY_VIOLATION) {
                throw new ConflictException('Este lote já tem retiradas registradas e não pode ser excluído');
            }
            throw error;
        }
    }

    async getStaffRanking(tenantId: string, storeId: string | null) {
        const query = this.batchRepository
            .createQueryBuilder('batch')
            .select('batch.created_by_user_id', 'userId')
            .addSelect('COUNT(batch.id)', 'batchCount')
            .leftJoin('users', 'user', 'user.id = batch.created_by_user_id')
            .addSelect('user.name', 'userName')
            .where('batch.tenant_id = :tenantId', { tenantId })
            .andWhere('batch.created_by_user_id IS NOT NULL')
            .groupBy('batch.created_by_user_id')
            .addGroupBy('user.name')
            .orderBy('COUNT(batch.id)', 'DESC')
            .limit(10);

        if (storeId) {
            query.andWhere('batch.store_id = :storeId', { storeId });
        }

        const result = await query.getRawMany();

        return result.map((row: any, index: number) => ({
            rank: index + 1,
            userId: row.userId,
            name: row.userName || 'Usuário Desconhecido',
            batchesCreated: parseInt(row.batchCount, 10),
        }));
    }

    async getTrend(tenantId: string, storeId: string | null) {
        const today = new Date();
        const sixMonthsAgo = new Date(today.getFullYear(), today.getMonth() - 5, 1);

        const query = this.batchRepository
            .createQueryBuilder('batch')
            .select("TO_CHAR(batch.expirationDate, 'YYYY-MM')", 'month')
            .addSelect('COUNT(batch.id)', 'count')
            .where('batch.tenant_id = :tenantId', { tenantId })
            .andWhere('batch.expirationDate >= :sixMonthsAgo', { sixMonthsAgo })
            .andWhere('batch.expirationDate < :today', { today })
            .groupBy("TO_CHAR(batch.expirationDate, 'YYYY-MM')")
            .orderBy("month", 'ASC');

        if (storeId) {
            query.andWhere('batch.store_id = :storeId', { storeId });
        }

        const result = await query.getRawMany();

        const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

        return result.map((row: any) => {
            const [year, month] = row.month.split('-');
            const monthIndex = parseInt(month, 10) - 1;
            return {
                month: monthNames[monthIndex],
                year,
                vencimentos: parseInt(row.count, 10),
            };
        });
    }
}
