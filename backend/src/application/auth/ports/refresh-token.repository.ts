/**
 * Refresh Token Repository Interface (Port)
 * 
 * Application Layer - Contrato para persistência de refresh tokens.
 */

export interface RefreshTokenProps {
    id: string;
    tokenHash: string;
    userId: string;
    isRevoked: boolean;
    expiresAt: Date;
    createdAt: Date;
}

export interface CreateRefreshTokenInput {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
}

export interface IRefreshTokenRepository {
    create(input: CreateRefreshTokenInput): Promise<RefreshTokenProps>;
    findById(id: string): Promise<RefreshTokenProps | null>;
    findByUserId(userId: string): Promise<RefreshTokenProps[]>;
    revoke(id: string): Promise<void>;
    revokeAllForUser(userId: string): Promise<void>;
}

export const REFRESH_TOKEN_REPOSITORY = Symbol('IRefreshTokenRepository');
