import {
    Controller,
    Get,
    Post,
    Body,
    Inject,
    UseGuards,
    ParseUUIDPipe,
    Put,
    Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../infrastructure/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../infrastructure/auth/guards/roles.guard';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';
import { GetTenantContext } from '../../../shared/decorators/tenant-context.decorator';
import { TenantContext } from '../../../application/auth/value-objects/tenant-context.vo';
import { requireTenant } from '../../../shared/tenant/require-tenant';
import { toHttpError } from '../errors/to-http-error';
import { CreateStoreDto, UpdateStoreDto } from '../dto/store.dto';
import { CreateStoreUseCase } from '../../../application/auth/use-cases/create-store.use-case';
import { ListStoresUseCase } from '../../../application/auth/use-cases/list-stores.use-case';
import { UpdateStoreUseCase } from '../../../application/auth/use-cases/update-store.use-case';

@ApiTags('stores')
@ApiBearerAuth('JWT-auth')
@Controller('stores')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StoresController {
    constructor(
        @Inject(CreateStoreUseCase)
        private readonly createStoreUseCase: CreateStoreUseCase,
        @Inject(ListStoresUseCase)
        private readonly listStoresUseCase: ListStoresUseCase,
        @Inject(UpdateStoreUseCase)
        private readonly updateStoreUseCase: UpdateStoreUseCase,
    ) { }

    @Post()
    @Roles(UserRole.SYSTEM_ADMIN, UserRole.SUPERVISOR)
    @ApiOperation({ summary: 'Criar nova loja', description: 'Cadastra uma nova loja para o tenant atual.' })
    @ApiBody({
        schema: {
            type: 'object',
            required: ['name'],
            properties: {
                name: { type: 'string', example: 'Matriz - Centro' },
            },
        },
    })
    @ApiResponse({ status: 201, description: 'Loja criada com sucesso' })
    async create(
        @GetTenantContext() context: TenantContext,
        @Body() body: CreateStoreDto
    ) {
        const { tenantId } = requireTenant(context);

        const store = await this.createStoreUseCase.execute({
            name: body.name,
            tenantId,
        });

        return {
            success: true,
            data: {
                id: store.id,
                name: store.name,
                active: store.active,
            },
        };
    }

    @Get()
    @ApiOperation({ summary: 'Listar lojas', description: 'Lista todas as lojas do tenant.' })
    @ApiResponse({ status: 200, description: 'Lista de lojas retornada com sucesso' })
    async list(@GetTenantContext() context: TenantContext) {
        const { tenantId } = requireTenant(context);

        const stores = await this.listStoresUseCase.execute(tenantId);

        return {
            success: true,
            data: stores.map(store => ({
                id: store.id,
                name: store.name,
                active: store.active,
            })),
        };
    }

    @Put(':id')
    @Roles(UserRole.SYSTEM_ADMIN, UserRole.SUPERVISOR)
    @ApiOperation({ summary: 'Atualizar loja', description: 'Atualiza os dados de uma loja existente.' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                name: { type: 'string', example: 'Matriz - Centro (Editado)' },
                active: { type: 'boolean', example: true },
            },
        },
    })
    @ApiResponse({ status: 200, description: 'Loja atualizada com sucesso' })
    async update(
        @GetTenantContext() context: TenantContext,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() body: UpdateStoreDto
    ) {
        const { tenantId } = requireTenant(context);

        const store = await toHttpError(this.updateStoreUseCase.execute({
            id,
            tenantId,
            name: body.name,
            active: body.active,
        }));

        return {
            success: true,
            data: {
                id: store.id,
                name: store.name,
                active: store.active,
            },
        };
    }
}
