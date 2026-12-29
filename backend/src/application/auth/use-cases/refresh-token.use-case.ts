/**
 * Refresh Token Use Case
 * 
 * Application Layer - Caso de uso para renovar access token.
 */

import { ITokenService } from '../ports/token-service';
import { IRefreshTokenRepository } from '../ports/refresh-token.repository';
import { IUserRepository } from '../ports/user.repository';
import * as crypto from 'crypto';

export interface RefreshTokenInput {
    refreshToken: string;
}

export interface RefreshTokenOutput {
    token: string;
    refreshToken: string;
    user: {
        id: string;
        name: string;
        role: string;
    };
}

export class RefreshTokenUseCase {
    constructor(
        private readonly refreshTokenRepository: IRefreshTokenRepository,
        private readonly userRepository: IUserRepository,
        private readonly tokenService: ITokenService,
    ) { }

    async execute(input: RefreshTokenInput): Promise<RefreshTokenOutput> {
        // 1. Extrair ID e Token do input (formato esperado: uuid.hexstring)
        const [id, tokenValue] = input.refreshToken.split('.');

        if (!id || !tokenValue) {
            throw new Error('Invalid refresh token format');
        }

        // 2. Buscar token no banco
        const persistedToken = await this.refreshTokenRepository.findById(id);

        if (!persistedToken) {
            throw new Error('Refresh token not found');
        }

        // 3. Validar se não está revogado ou expirado
        if (persistedToken.isRevoked) {
            // Risco de segurança: revoke all? (Reuse detection strategy)
            await this.refreshTokenRepository.revokeAllForUser(persistedToken.userId);
            throw new Error('Refresh token revoked');
        }

        if (new Date() > persistedToken.expiresAt) {
            throw new Error('Refresh token expired');
        }

        // 4. Validar hash
        const hash = crypto.createHash('sha256').update(tokenValue).digest('hex');
        if (hash !== persistedToken.tokenHash) {
            throw new Error('Invalid refresh token');
        }

        // 5. Buscar usuário
        // Sem filtro de empresa: o token já identifica o dono, e ainda não há contexto aqui
        const user = await this.userRepository.findById(null, persistedToken.userId);

        if (!user) {
            throw new Error('User not found');
        }

        // Usuário desativado não renova o acesso
        if (!user.isActive()) {
            await this.refreshTokenRepository.revokeAllForUser(user.id);
            throw new Error('User is inactive');
        }

        // 6. Rotacionar tokens (Refresh Rotation)
        // Revogar o atual
        await this.refreshTokenRepository.revoke(id);

        // Gerar novo access token
        const accessToken = this.tokenService.sign({
            sub: user.id,
            role: user.role,
            tenantId: user.tenantId,
            storeId: user.storeId,
        });

        // Gerar novo refresh token
        const newRefreshTokenValue = crypto.randomBytes(32).toString('hex');
        const newRefreshTokenHash = crypto.createHash('sha256').update(newRefreshTokenValue).digest('hex');
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 dias

        const newRefreshToken = await this.refreshTokenRepository.create({
            tokenHash: newRefreshTokenHash,
            userId: user.id,
            expiresAt: expiresAt,
        });

        return {
            token: accessToken,
            refreshToken: `${newRefreshToken.id}.${newRefreshTokenValue}`,
            user: {
                id: user.id,
                name: user.name,
                role: user.role,
            },
        };
    }
}
