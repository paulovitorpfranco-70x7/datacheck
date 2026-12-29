/**
 * Users Controller
 * 
 * Presentation Layer - Controller para gerenciamento de usuários.
 */

import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    UseGuards,
    Inject,
    ForbiddenException,
    ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CreateUserUseCase } from '../../../application/auth/use-cases/create-user.use-case';
import { ListUsersUseCase } from '../../../application/auth/use-cases/list-users.use-case';
import { UpdateUserUseCase } from '../../../application/auth/use-cases/update-user.use-case';
import { DeleteUserUseCase } from '../../../application/auth/use-cases/delete-user.use-case';
import { IUserRepository, USER_REPOSITORY } from '../../../application/auth/ports/user.repository';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { JwtAuthGuard } from '../../../infrastructure/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../../infrastructure/auth/guards/roles.guard';
import { Roles } from '../../../shared/decorators/roles.decorator';
import { User } from '../../../core/auth/entities/user.entity';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';
import { GetTenantContext } from '../../../shared/decorators/tenant-context.decorator';
import { TenantContext } from '../../../application/auth/value-objects/tenant-context.vo';
import { requireTenant } from '../../../shared/tenant/require-tenant';
import { toHttpError } from '../errors/to-http-error';

@ApiTags('users')
@ApiBearerAuth('JWT-auth')
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPERVISOR, UserRole.STORE_MANAGER)
export class UsersController {
    constructor(
        @Inject(CreateUserUseCase)
        private readonly createUserUseCase: CreateUserUseCase,
        @Inject(ListUsersUseCase)
        private readonly listUsersUseCase: ListUsersUseCase,
        @Inject(UpdateUserUseCase)
        private readonly updateUserUseCase: UpdateUserUseCase,
        @Inject(DeleteUserUseCase)
        private readonly deleteUserUseCase: DeleteUserUseCase,
        @Inject(USER_REPOSITORY)
        private readonly userRepository: IUserRepository,
    ) { }

    @Get()
    @ApiOperation({ summary: 'Listar usuários', description: 'Supervisor vê a empresa inteira; gerente vê a própria loja.' })
    @ApiResponse({ status: 200, description: 'Lista retornada com sucesso' })
    async list(@GetTenantContext() context: TenantContext) {
        const { tenantId, storeId } = requireTenant(context);
        const users = await this.listUsersUseCase.execute(tenantId, storeId);

        return {
            success: true,
            data: UserResponseDto.fromEntities(users),
        };
    }

    @Post()
    @Throttle({ default: { limit: 10, ttl: 60000 } })
    @ApiOperation({ summary: 'Criar usuário', description: 'Cria um usuário na empresa de quem está cadastrando' })
    @ApiBody({ type: CreateUserDto })
    @ApiResponse({ status: 201, description: 'Usuário criado com sucesso' })
    @ApiResponse({ status: 403, description: 'Perfil ou loja acima do que quem cadastra pode conceder' })
    async create(@GetTenantContext() context: TenantContext, @Body() dto: CreateUserDto) {
        const currentUser = await this.loadCurrentUser(context);

        const user = await toHttpError(this.createUserUseCase.execute(
            {
                name: dto.name,
                cpf: dto.cpf,
                matricula: dto.matricula,
                password: dto.password,
                role: dto.role,
                storeId: dto.storeId,
                createdBy: currentUser.id,
            },
            currentUser,
        ));

        return {
            success: true,
            message: 'Usuário criado com sucesso',
            data: UserResponseDto.fromEntity(user),
        };
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar usuário', description: 'Atualiza dados de um usuário existente' })
    @ApiResponse({ status: 200, description: 'Usuário atualizado com sucesso' })
    @ApiResponse({ status: 403, description: 'Usuário acima de quem edita, ou de outra loja' })
    async update(
        @GetTenantContext() context: TenantContext,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateUserDto,
    ) {
        const currentUser = await this.loadCurrentUser(context);

        const user = await toHttpError(this.updateUserUseCase.execute(
            {
                userId: id,
                name: dto.name,
                matricula: dto.matricula,
                role: dto.role,
                storeId: dto.storeId,
                active: dto.active,
                newPassword: dto.newPassword,
            },
            currentUser,
        ));

        return {
            success: true,
            message: 'Usuário atualizado com sucesso',
            data: UserResponseDto.fromEntity(user),
        };
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Excluir usuário', description: 'Exclui permanentemente um usuário. Só supervisor.' })
    @ApiResponse({ status: 200, description: 'Usuário excluído com sucesso' })
    async delete(@GetTenantContext() context: TenantContext, @Param('id', ParseUUIDPipe) id: string) {
        const currentUser = await this.loadCurrentUser(context);
        await toHttpError(this.deleteUserUseCase.execute(id, currentUser));

        return {
            success: true,
            message: 'Usuário excluído com sucesso',
        };
    }

    /**
     * Lê do banco quem está fazendo a ação. O papel do token pode estar
     * desatualizado; o que vale para alterar usuários é o cadastro atual.
     */
    private async loadCurrentUser(context: TenantContext): Promise<User> {
        const { tenantId, userId } = requireTenant(context);
        const user = await this.userRepository.findById(tenantId, userId);

        if (!user || !user.isActive()) {
            throw new ForbiddenException('Usuário autenticado não encontrado ou inativo');
        }

        return user;
    }
}
