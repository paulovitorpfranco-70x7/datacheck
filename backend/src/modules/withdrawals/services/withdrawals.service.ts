import { Injectable, NotFoundException, BadRequestException, ForbiddenException, Inject } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { Withdrawal } from '../entities/withdrawal.entity';
import { UserOrmEntity } from '../../../infrastructure/auth/persistence/user.orm-entity';
import { Batch } from '../../products/entities/batch.entity';
import { IWithdrawalRepository } from '../../../domain/repositories/IWithdrawalRepository';
import { CreateWithdrawalDto } from '../dto/create-withdrawal.dto';
import { ReturnWithdrawalDto } from '../dto/return-withdrawal.dto';
import { PaginationDto } from '../../../shared/dto/pagination.dto';
import { TenantScope } from '../../../shared/tenant/require-tenant';

/**
 * Withdrawals Service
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
export class WithdrawalsService {
    constructor(
        @Inject('IWithdrawalRepository')
        private withdrawalRepository: IWithdrawalRepository,
        @InjectDataSource()
        private dataSource: DataSource,
    ) { }

    /**
     * Registra a retirada e baixa o estoque na mesma transação.
     *
     * O lote fica travado até o fim: se duas pessoas retirarem ao mesmo tempo,
     * a segunda espera e confere a quantidade já atualizada.
     */
    async create(scope: TenantScope, dto: CreateWithdrawalDto) {
        return this.dataSource.transaction(async (manager) => {
            const batch = await this.lockBatch(manager, scope, dto.batchId);

            if (dto.withdrawnQuantity <= 0) {
                throw new BadRequestException('Quantidade deve ser maior que zero');
            }

            if (dto.withdrawnQuantity > batch.quantity) {
                throw new BadRequestException(`Quantidade insuficiente. Disponível: ${batch.quantity}`);
            }

            batch.quantity -= dto.withdrawnQuantity;
            await manager.save(Batch, batch);

            // Empresa e loja vêm do lote já conferido, nunca do corpo da requisição
            const withdrawal = await manager.save(Withdrawal, manager.create(Withdrawal, {
                batchId: batch.id,
                withdrawnQuantity: dto.withdrawnQuantity,
                withdrawnDate: dto.withdrawnDate,
                withdrawnBy: await this.userName(manager, scope),
                reason: dto.reason,
                status: 'withdrawn',
                tenantId: batch.tenantId,
                storeId: batch.storeId,
            }));

            return { ...withdrawal, batch };
        });
    }

    async findAll(
        tenantId: string,
        storeId: string | null, // null para supervisor
        filters?: {
            status?: string;
            startDate?: string;
            endDate?: string;
        },
        pagination?: PaginationDto
    ) {
        const { page = 1, limit = 10 } = pagination || {};
        const skip = (page - 1) * limit;

        const query = this.withdrawalRepository.createQueryBuilder('withdrawal')
            .leftJoinAndSelect('withdrawal.batch', 'batch')
            .leftJoinAndSelect('batch.product', 'product')
            // Filtro por tenant
            .where('withdrawal.tenantId = :tenantId', { tenantId })
            .orderBy('withdrawal.withdrawnDate', 'DESC');

        // Filtro por store se aplicável
        if (storeId) {
            query.andWhere('withdrawal.storeId = :storeId', { storeId });
        }

        if (filters?.status) {
            query.andWhere('withdrawal.status = :status', { status: filters.status });
        }

        if (filters?.startDate && filters?.endDate) {
            query.andWhere('withdrawal.withdrawnDate BETWEEN :startDate AND :endDate', {
                startDate: filters.startDate,
                endDate: filters.endDate
            });
        }

        query
            .orderBy('withdrawal.withdrawnDate', 'DESC')
            .addOrderBy('withdrawal.id', 'ASC')
            .skip(skip)
            .take(limit);

        const [withdrawals, total] = await query.getManyAndCount();

        return {
            data: withdrawals,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            }
        };
    }

    async findOne(scope: TenantScope, id: string) {
        const withdrawal = await this.withdrawalRepository.findOne({
            where: { id, ...this.scopeFilter(scope) },
            relations: ['batch', 'batch.product'],
        });

        if (!withdrawal) {
            throw new NotFoundException('Retirada não encontrada');
        }

        return withdrawal;
    }

    /**
     * Devolve produtos à venda: muda a retirada e repõe o estoque na mesma transação.
     */
    async returnToSales(scope: TenantScope, id: string, dto: ReturnWithdrawalDto) {
        return this.dataSource.transaction(async (manager) => {
            const withdrawal = await this.lockOpenWithdrawal(manager, scope, id);

            if (dto.returnedQuantity <= 0) {
                throw new BadRequestException('Quantidade deve ser maior que zero');
            }

            if (dto.returnedQuantity > withdrawal.withdrawnQuantity) {
                throw new BadRequestException(`Quantidade inválida. Retirado: ${withdrawal.withdrawnQuantity}`);
            }

            const batch = await this.lockBatch(manager, scope, withdrawal.batchId);
            batch.quantity += dto.returnedQuantity;
            await manager.save(Batch, batch);

            withdrawal.returnedDate = dto.returnedDate;
            withdrawal.returnedQuantity = dto.returnedQuantity;
            withdrawal.returnedBy = await this.userName(manager, scope);
            withdrawal.returnReason = dto.returnReason;
            withdrawal.status = 'returned';

            return manager.save(Withdrawal, withdrawal);
        });
    }

    async discard(scope: TenantScope, id: string) {
        return this.dataSource.transaction(async (manager) => {
            const withdrawal = await this.lockOpenWithdrawal(manager, scope, id);
            withdrawal.status = 'discarded';
            return manager.save(Withdrawal, withdrawal);
        });
    }

    /** Filtro de empresa e, quando o usuário tem loja, também de loja. */
    private scopeFilter(scope: TenantScope) {
        return {
            tenantId: scope.tenantId,
            ...(scope.storeId ? { storeId: scope.storeId } : {}),
        };
    }

    /** Quem fez vem do login, não do que a tela envia. */
    private async userName(manager: EntityManager, scope: TenantScope): Promise<string> {
        const user = await manager.findOneBy(UserOrmEntity, { id: scope.userId, tenantId: scope.tenantId, active: true });
        if (!user) {
            throw new ForbiddenException('Usuário não encontrado ou inativo');
        }
        return user.name;
    }

    private async lockBatch(manager: EntityManager, scope: TenantScope, batchId: string): Promise<Batch> {
        const batch = await manager.findOne(Batch, {
            where: { id: batchId, ...this.scopeFilter(scope) },
            lock: { mode: 'pessimistic_write' },
        });

        if (!batch) {
            throw new NotFoundException('Lote não encontrado');
        }

        return batch;
    }

    private async lockOpenWithdrawal(manager: EntityManager, scope: TenantScope, id: string): Promise<Withdrawal> {
        const withdrawal = await manager.findOne(Withdrawal, {
            where: { id, ...this.scopeFilter(scope) },
            lock: { mode: 'pessimistic_write' },
        });

        if (!withdrawal) {
            throw new NotFoundException('Retirada não encontrada');
        }

        if (withdrawal.status !== 'withdrawn') {
            throw new BadRequestException('Produto não está retirado');
        }

        return withdrawal;
    }

    async getStats(
        tenantId: string,
        storeId: string | null,
        startDate?: string,
        endDate?: string
    ) {
        const query = this.withdrawalRepository.createQueryBuilder('withdrawal')
            .leftJoinAndSelect('withdrawal.batch', 'batch')
            .leftJoinAndSelect('batch.product', 'product')
            // Filtro por tenant
            .where('withdrawal.tenantId = :tenantId', { tenantId });

        // Filtro por store se aplicável
        if (storeId) {
            query.andWhere('withdrawal.storeId = :storeId', { storeId });
        }

        if (startDate && endDate) {
            query.andWhere('withdrawal.withdrawnDate BETWEEN :startDate AND :endDate', {
                startDate,
                endDate
            });
        }

        const withdrawals = await query.getMany();

        const stats = {
            total: withdrawals.length,
            byStatus: {
                withdrawn: withdrawals.filter((w: Withdrawal) => w.status === 'withdrawn').length,
                returned: withdrawals.filter((w: Withdrawal) => w.status === 'returned').length,
                discarded: withdrawals.filter((w: Withdrawal) => w.status === 'discarded').length,
            },
            totalQuantityWithdrawn: withdrawals.reduce((sum: number, w: Withdrawal) => sum + w.withdrawnQuantity, 0),
            totalQuantityReturned: withdrawals.reduce((sum: number, w: Withdrawal) => sum + (w.returnedQuantity || 0), 0),
            estimatedLoss: withdrawals
                .filter((w: Withdrawal) => w.status === 'discarded')
                .reduce((sum: number, w: Withdrawal) => sum + (w.batch?.product?.averageCost || 0) * w.withdrawnQuantity, 0)
        };

        return stats;
    }
}
