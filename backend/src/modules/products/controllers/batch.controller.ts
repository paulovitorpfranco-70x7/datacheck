import {
    Body,
    Controller,
    Delete,
    Get,
    Inject,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BatchService } from '../services/batch.service';
import { JwtAuthGuard } from '../../../infrastructure/auth/guards/jwt-auth.guard';
import { GetTenantContext } from '../../../shared/decorators/tenant-context.decorator';
import { TenantContext } from '../../../application/auth/value-objects/tenant-context.vo';
import { requireStore, requireTenant } from '../../../shared/tenant/require-tenant';
import { PaginationDto } from '../../../shared/dto/pagination.dto';
import { CreateBatchDto } from '../dto/create-batch.dto';
import { UpdateBatchDto } from '../dto/update-batch.dto';

/**
 * Batch Controller
 *
 * Empresa, loja e usuário vêm sempre do token (TenantContext), nunca do corpo
 * da requisição. Sem empresa no token, a resposta é 403.
 */
@ApiTags('batches')
@ApiBearerAuth('JWT-auth')
@Controller('batches')
@UseGuards(JwtAuthGuard)
export class BatchController {
    constructor(
        @Inject(BatchService)
        private readonly batchService: BatchService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Criar novo lote', description: 'Cadastra um lote pelo EAN do produto, na loja do usuário.' })
    @ApiResponse({ status: 201, description: 'Lote criado com sucesso' })
    @ApiResponse({ status: 400, description: 'Dados inválidos' })
    @ApiResponse({ status: 404, description: 'EAN não encontrado' })
    async create(@GetTenantContext() context: TenantContext, @Body() dto: CreateBatchDto) {
        const { tenantId, storeId, userId } = requireStore(context);

        const batch = await this.batchService.createByEan(tenantId, storeId, userId, {
            ean: dto.ean,
            quantity: dto.quantity,
            expirationDate: new Date(dto.expirationDate),
            batchNumber: dto.batchNumber,
            isExternal: dto.isExternal,
            arrivalDate: dto.arrivalDate ? new Date(dto.arrivalDate) : undefined,
            originStoreName: dto.originStoreName,
        });

        return {
            success: true,
            message: 'Lote registrado com sucesso',
            data: batch,
        };
    }

    @Get()
    @ApiOperation({ summary: 'Listar lotes', description: 'Lista os lotes que o usuário pode ver, com filtros opcionais.' })
    @ApiResponse({ status: 200, description: 'Lista de lotes retornada com sucesso' })
    async listBatches(@GetTenantContext() context: TenantContext, @Query() query: PaginationDto) {
        const { tenantId, storeId, role, userId } = requireTenant(context);

        return this.batchService.findAll(
            tenantId,
            storeId,
            role,
            userId,
            {
                status: query.status as any,
                curve: query.curve as any,
                isExternal: query.isExternal === 'true' ? true : (query.isExternal === 'false' ? false : undefined),
            },
            query,
        );
    }

    @Get('stats')
    @ApiOperation({ summary: 'Obter estatísticas de lotes' })
    async getStats(@GetTenantContext() context: TenantContext) {
        const { tenantId, storeId, role, userId } = requireTenant(context);
        return this.batchService.getStats(tenantId, storeId, role, userId);
    }

    @Get('urgent')
    @ApiOperation({ summary: 'Listar lotes urgentes' })
    async getUrgent(@GetTenantContext() context: TenantContext) {
        const { tenantId, storeId, role, userId } = requireTenant(context);

        const result = await this.batchService.findAll(tenantId, storeId, role, userId, {}, { page: 1, limit: 100 });
        const urgent = result.data
            .filter((batch) => batch.status === 'danger' || batch.status === 'expired')
            .slice(0, 10);

        return {
            total: urgent.length,
            batches: urgent,
        };
    }

    @Get('stats-by-curve')
    @ApiOperation({ summary: 'Estatísticas por curva ABC' })
    async getStatsByCurve(@GetTenantContext() context: TenantContext) {
        const { tenantId, storeId, role, userId } = requireTenant(context);
        return this.batchService.getStatsByCurve(tenantId, storeId, role, userId);
    }

    @Get('staff-ranking')
    @ApiOperation({ summary: 'Ranking de funcionários' })
    async getStaffRanking(@GetTenantContext() context: TenantContext) {
        const { tenantId, storeId } = requireTenant(context);

        return {
            success: true,
            data: await this.batchService.getStaffRanking(tenantId, storeId),
        };
    }

    @Get('trend')
    @ApiOperation({ summary: 'Tendência de vencimentos' })
    async getTrend(@GetTenantContext() context: TenantContext) {
        const { tenantId, storeId } = requireTenant(context);

        return {
            success: true,
            data: await this.batchService.getTrend(tenantId, storeId),
        };
    }

    // As rotas com :id ficam depois das rotas fixas, senão "stats" viraria um id.

    @Get(':id')
    @ApiOperation({ summary: 'Buscar lote por ID' })
    @ApiParam({ name: 'id', description: 'ID do lote' })
    @ApiResponse({ status: 404, description: 'Lote não existe ou está fora do alcance do usuário' })
    async findOne(@GetTenantContext() context: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            data: await this.batchService.findOne(requireTenant(context), id),
        };
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar lote' })
    @ApiParam({ name: 'id', description: 'ID do lote' })
    @ApiResponse({ status: 404, description: 'Lote não existe ou está fora do alcance do usuário' })
    async update(
        @GetTenantContext() context: TenantContext,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateBatchDto,
    ) {
        const batch = await this.batchService.update(requireTenant(context), id, {
            quantity: dto.quantity,
            expirationDate: dto.expirationDate ? new Date(dto.expirationDate) : undefined,
            batchNumber: dto.batchNumber,
        });

        return {
            success: true,
            message: 'Lote atualizado com sucesso',
            data: batch,
        };
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Deletar lote' })
    @ApiParam({ name: 'id', description: 'ID do lote' })
    @ApiResponse({ status: 404, description: 'Lote não existe ou está fora do alcance do usuário' })
    @ApiResponse({ status: 409, description: 'Lote já tem retiradas registradas' })
    async delete(@GetTenantContext() context: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
        await this.batchService.delete(requireTenant(context), id);

        return {
            success: true,
            message: 'Lote removido com sucesso',
        };
    }
}
