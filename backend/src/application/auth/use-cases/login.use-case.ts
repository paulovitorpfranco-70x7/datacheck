/**
 * Login Use Case
 * 
 * Application Layer - Caso de uso para autenticação.
 * Depende apenas de interfaces (ports).
 * Lança exceções semânticas, não HTTP.
 */

import { User } from '../../../core/auth/entities/user.entity';
import { IUserRepository } from '../ports/user.repository';
import { IPasswordHasher } from '../ports/password-hasher';
import { ITokenService } from '../ports/token-service';
import { IRefreshTokenRepository } from '../ports/refresh-token.repository';
import { InvalidCredentialsError } from '../errors/invalid-credentials.error';
import * as crypto from 'crypto';

export interface LoginInput {
    identifier: string;
    password: string;
}

export interface LoginOutput {
    token: string;
    refreshToken: string; // [NEW] Refresh Token
    user: User;
}

export class LoginUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly passwordHasher: IPasswordHasher,
        private readonly tokenService: ITokenService,
        private readonly refreshTokenRepository: IRefreshTokenRepository, // [NEW]
    ) { }

    async execute(input: LoginInput): Promise<LoginOutput> {
        // 1. Buscar usuário por matrícula primeiro, depois por CPF
        let user: User | null = null;
        try {
            user = await this.userRepository.findByMatricula(input.identifier);
        } catch {
            // Coluna matricula pode não existir ainda — ignora e tenta CPF
        }
        if (!user) {
            user = await this.userRepository.findByCpf(input.identifier);
        }

        if (!user) {
            throw new InvalidCredentialsError();
        }

        // 2. Verificar se usuário está ativo
        if (!user.isActive()) {
            throw new InvalidCredentialsError();
        }

        // 3. Comparar senha (via infraestrutura)
        const isPasswordValid = await this.passwordHasher.compare(
            input.password,
            user.passwordHash,
        );

        if (!isPasswordValid) {
            throw new InvalidCredentialsError();
        }

        // 4. Gerar token (via infraestrutura) com contexto multi-tenant
        const token = this.tokenService.sign({
            sub: user.id,
            role: user.role,
            tenantId: user.tenantId,
            storeId: user.storeId,
        });

        // 5. [NEW] Gerar Refresh Token
        const refreshTokenValue = crypto.randomBytes(32).toString('hex');
        const refreshTokenHash = crypto.createHash('sha256').update(refreshTokenValue).digest('hex');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 dias

        const refreshToken = await this.refreshTokenRepository.create({
            tokenHash: refreshTokenHash,
            userId: user.id,
            expiresAt: expiresAt,
        });

        const refreshTokenString = `${refreshToken.id}.${refreshTokenValue}`;

        return { token, refreshToken: refreshTokenString, user };
    }
}
