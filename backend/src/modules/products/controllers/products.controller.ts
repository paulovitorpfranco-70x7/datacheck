import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseArrayPipe,
    ParseUUIDPipe,
    Post,
    Put,
    Query,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { TenantContext } from '../../../application/auth/value-objects/tenant-context.vo';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';
import { JwtAuthGuard } from '../../../infrastructure/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../infrastructure/auth/guards/roles.guard';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { GetTenantContext } from '../../../shared/decorators/tenant-context.decorator';
import { PaginationDto } from '../../../shared/dto/pagination.dto';
import { requireTenant } from '../../../shared/tenant/require-tenant';
import { CreateProductDto, StockCurve, UpdateProductDto } from '../dto/product.dto';
import { ImportService } from '../services/import.service';
import { ProductsService } from '../services/products.service';

/**
 * Catálogo da empresa.
 *
 * Qualquer pessoa da loja cadastra um produto novo, porque é no balcão que ele
 * aparece. Alterar, remover e importar ficam com gerente e supervisor.
 */
@ApiTags('products')
@ApiBearerAuth('JWT-auth')
@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductsController {
    constructor(
        private readonly productsService: ProductsService,
        private readonly importService: ImportService,
    ) { }

    @Post('import-batch')
    @Roles(UserRole.SUPERVISOR, UserRole.STORE_MANAGER)
    @ApiOperation({ summary: 'Importar produtos', description: 'Recebe as linhas da planilha, lida no navegador. Máximo de 200 por chamada.' })
    async importBatch(
        @GetTenantContext() context: TenantContext,
        @Body(new ParseArrayPipe({ items: Object })) rows: Record<string, unknown>[],
    ) {
        return this.importService.importRows(requireTenant(context).tenantId, rows);
    }

    @Get()
    @ApiOperation({ summary: 'Listar produtos' })
    @ApiQuery({ name: 'curve', required: false, enum: ['A', 'B', 'C'] })
    @ApiQuery({ name: 'search', required: false, description: 'Descrição ou EAN' })
    async listProducts(
        @GetTenantContext() context: TenantContext,
        @Query() pagination: PaginationDto,
        @Query('search') search?: string,
    ) {
        return this.productsService.list(requireTenant(context).tenantId, {
            curve: pagination.curve as StockCurve | undefined,
            search,
            page: pagination.page ?? 1,
            limit: pagination.limit ?? 10,
        });
    }

    @Get('stats')
    @ApiOperation({ summary: 'Contagem de produtos por curva ABC' })
    async getStats(@GetTenantContext() context: TenantContext) {
        return this.productsService.getStats(requireTenant(context).tenantId);
    }

    @Get(':ean')
    @ApiOperation({ summary: 'Buscar produto por EAN', description: 'Responde found: false quando não existe.' })
    async findByEan(@GetTenantContext() context: TenantContext, @Param('ean') ean: string) {
        const product = await this.productsService.findByEan(requireTenant(context).tenantId, ean);
        return product ? { found: true, product } : { found: false, message: 'Produto não encontrado', ean };
    }

    @Post()
    @ApiOperation({ summary: 'Cadastrar produto' })
    @ApiResponse({ status: 409, description: 'EAN já cadastrado na empresa' })
    async createProduct(@GetTenantContext() context: TenantContext, @Body() dto: CreateProductDto) {
        return {
            success: true,
            message: 'Produto cadastrado com sucesso',
            product: await this.productsService.create(requireTenant(context).tenantId, dto),
        };
    }

    @Put(':id')
    @Roles(UserRole.SUPERVISOR, UserRole.STORE_MANAGER)
    @ApiOperation({ summary: 'Atualizar produto' })
    async updateProduct(
        @GetTenantContext() context: TenantContext,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateProductDto,
    ) {
        return {
            success: true,
            message: 'Produto atualizado com sucesso',
            product: await this.productsService.update(requireTenant(context).tenantId, id, dto),
        };
    }

    @Delete(':id')
    @Roles(UserRole.SUPERVISOR, UserRole.STORE_MANAGER)
    @ApiOperation({ summary: 'Remover produto', description: 'Exclusão lógica: os lotes antigos continuam legíveis.' })
    async deleteProduct(@GetTenantContext() context: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
        await this.productsService.remove(requireTenant(context).tenantId, id);
        return { success: true, message: 'Produto removido com sucesso' };
    }
}
