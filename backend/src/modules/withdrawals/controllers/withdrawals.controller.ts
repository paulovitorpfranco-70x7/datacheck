import {
    Body,
    Controller,
    Get,
    Inject,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { WithdrawalsService } from '../services/withdrawals.service';
import { CreateWithdrawalDto } from '../dto/create-withdrawal.dto';
import { ReturnWithdrawalDto } from '../dto/return-withdrawal.dto';
import { PaginationDto } from '../../../shared/dto/pagination.dto';
import { JwtAuthGuard } from '../../../infrastructure/auth/guards/jwt-auth.guard';
import { GetTenantContext } from '../../../shared/decorators/tenant-context.decorator';
import { TenantContext } from '../../../application/auth/value-objects/tenant-context.vo';
import { requireTenant } from '../../../shared/tenant/require-tenant';

/**
 * Withdrawals Controller
 *
 * Empresa e loja vêm sempre do token. Sem empresa no token, a resposta é 403.
 */
@ApiTags('withdrawals')
@ApiBearerAuth('JWT-auth')
@Controller('withdrawals')
@UseGuards(JwtAuthGuard)
export class WithdrawalsController {
    constructor(
        @Inject(WithdrawalsService)
        private readonly withdrawalsService: WithdrawalsService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Criar nova retirada' })
    async create(@GetTenantContext() context: TenantContext, @Body() dto: CreateWithdrawalDto) {
        return {
            success: true,
            message: 'Produto retirado da área de vendas',
            data: await this.withdrawalsService.create(requireTenant(context), dto),
        };
    }

    @Get()
    @ApiOperation({ summary: 'Listar retiradas' })
    async findAll(@GetTenantContext() context: TenantContext, @Query() query: PaginationDto) {
        const { tenantId, storeId } = requireTenant(context);

        return this.withdrawalsService.findAll(
            tenantId,
            storeId,
            { status: query.status, startDate: query.startDate, endDate: query.endDate },
            query,
        );
    }

    @Get('stats')
    @ApiOperation({ summary: 'Obter estatísticas de retiradas' })
    async getStats(@GetTenantContext() context: TenantContext, @Query() query: PaginationDto) {
        const { tenantId, storeId } = requireTenant(context);

        return {
            success: true,
            data: await this.withdrawalsService.getStats(tenantId, storeId, query.startDate, query.endDate),
        };
    }

    @Get(':id')
    @ApiOperation({ summary: 'Buscar retirada por ID' })
    @ApiParam({ name: 'id', description: 'ID da retirada' })
    async findOne(@GetTenantContext() context: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            data: await this.withdrawalsService.findOne(requireTenant(context), id),
        };
    }

    @Patch(':id/return')
    @ApiOperation({ summary: 'Retornar retirada para vendas' })
    @ApiParam({ name: 'id', description: 'ID da retirada' })
    async returnToSales(
        @GetTenantContext() context: TenantContext,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: ReturnWithdrawalDto,
    ) {
        return {
            success: true,
            message: 'Produtos retornados para vendas',
            data: await this.withdrawalsService.returnToSales(requireTenant(context), id, dto),
        };
    }

    @Patch(':id/discard')
    @ApiOperation({ summary: 'Descartar retirada' })
    @ApiParam({ name: 'id', description: 'ID da retirada' })
    async discard(@GetTenantContext() context: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
        return {
            success: true,
            message: 'Produtos descartados com sucesso',
            data: await this.withdrawalsService.discard(requireTenant(context), id),
        };
    }
}
