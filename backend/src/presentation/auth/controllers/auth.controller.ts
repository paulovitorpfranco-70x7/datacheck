/**
 * Auth Controller
 * 
 * Presentation Layer - Controller para autenticação.
 * Camada fina - apenas traduz HTTP para Use Cases.
 */

import {
    Controller,
    Post,
    Get,
    Body,
    UseGuards,
    UnauthorizedException,
    Inject,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { LoginUseCase } from '../../../application/auth/use-cases/login.use-case';
import { RefreshTokenUseCase } from '../../../application/auth/use-cases/refresh-token.use-case';
import { IUserRepository, USER_REPOSITORY } from '../../../application/auth/ports/user.repository';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { UserResponseDto } from '../dto/user-response.dto';
import { JwtAuthGuard } from '../../../infrastructure/auth/guards/jwt-auth.guard';
import { GetTenantContext } from '../../../shared/decorators/tenant-context.decorator';
import { TenantContext } from '../../../application/auth/value-objects/tenant-context.vo';
import { InvalidCredentialsError } from '../../../application/auth/errors/invalid-credentials.error';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    constructor(
        @Inject(LoginUseCase)
        private readonly loginUseCase: LoginUseCase,
        @Inject(RefreshTokenUseCase)
        private readonly refreshTokenUseCase: RefreshTokenUseCase,
        @Inject(USER_REPOSITORY)
        private readonly userRepository: IUserRepository,
    ) { }

    @Post('login')
    @ApiOperation({ summary: 'Fazer login', description: 'Autentica um usuário e retorna tokens JWT. Rate limit: 5 tentativas por minuto.' })
    @ApiBody({ type: LoginDto })
    @ApiResponse({ status: 200, description: 'Login realizado com sucesso' })
    @ApiResponse({ status: 401, description: 'Credenciais inválidas' })
    @ApiResponse({ status: 429, description: 'Muitas tentativas - aguarde 1 minuto' })
    @Throttle({ default: { limit: 5, ttl: 60000 } }) // 5 tentativas por minuto - Security Sprint PR-3
    async login(@Body() dto: LoginDto) {
        try {
            const result = await this.loginUseCase.execute({
                identifier: dto.identifier,
                password: dto.password,
            });

            return {
                success: true,
                message: 'Login realizado com sucesso',
                data: {
                    token: result.token,
                    refreshToken: result.refreshToken, // [NEW]
                    user: UserResponseDto.fromEntity(result.user),
                },
            };
        } catch (error) {
            if (error instanceof InvalidCredentialsError) {
                throw new UnauthorizedException('Credenciais inválidas');
            }
            throw error;
        }
    }

    @Post('refresh')
    @ApiOperation({ summary: 'Renovar token', description: 'Renova o token de acesso usando o refresh token. Implementa rotação de refresh tokens.' })
    @ApiBody({ type: RefreshTokenDto })
    @ApiResponse({ status: 200, description: 'Token renovado com sucesso' })
    @ApiResponse({ status: 401, description: 'Refresh token inválido ou expirado' })
    async refresh(@Body() dto: RefreshTokenDto) {
        try {
            const result = await this.refreshTokenUseCase.execute({
                refreshToken: dto.refreshToken,
            });

            return {
                success: true,
                message: 'Token renovado com sucesso',
                data: {
                    token: result.token,
                    refreshToken: result.refreshToken, // Rotated refresh token
                    user: result.user,
                },
            };
        } catch (error) {
            throw new UnauthorizedException(error instanceof Error ? error.message : 'Erro ao renovar token');
        }
    }

    @Get('me')
    @ApiOperation({ summary: 'Obter perfil do usuário', description: 'Retorna os dados do usuário autenticado' })
    @ApiBearerAuth('JWT-auth')
    @ApiResponse({ status: 200, description: 'Dados do usuário retornados com sucesso' })
    @ApiResponse({ status: 401, description: 'Não autorizado' })
    @UseGuards(JwtAuthGuard)
    async me(@GetTenantContext() context: TenantContext) {
        // TRAVA: buscar com filtro de tenant (system_admin pode buscar qualquer)
        const user = await this.userRepository.findById(context.tenantId, context.userId);
        if (!user) {
            return { success: false, message: 'Usuário não encontrado' };
        }
        return {
            success: true,
            data: UserResponseDto.fromEntity(user),
        };
    }
}
