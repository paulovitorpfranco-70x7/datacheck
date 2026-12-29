/**
 * Refresh Token Repository Implementation
 * 
 * Infrastructure Layer - Implementação do IRefreshTokenRepository usando TypeORM.
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
    IRefreshTokenRepository,
    RefreshTokenProps,
    CreateRefreshTokenInput
} from '../../../application/auth/ports/refresh-token.repository';
import { RefreshTokenOrmEntity } from './refresh-token.orm-entity';

@Injectable()
export class RefreshTokenRepositoryImpl implements IRefreshTokenRepository {
    constructor(
        @InjectRepository(RefreshTokenOrmEntity)
        private readonly repository: Repository<RefreshTokenOrmEntity>,
    ) { }

    async create(input: CreateRefreshTokenInput): Promise<RefreshTokenProps> {
        const entity = this.repository.create({
            tokenHash: input.tokenHash,
            userId: input.userId,
            expiresAt: input.expiresAt,
            isRevoked: false,
        });

        const saved = await this.repository.save(entity);
        return this.toProps(saved);
    }

    async findById(id: string): Promise<RefreshTokenProps | null> {
        const entity = await this.repository.findOne({ where: { id } });
        return entity ? this.toProps(entity) : null;
    }

    async findByUserId(userId: string): Promise<RefreshTokenProps[]> {
        const entities = await this.repository.find({ where: { userId } });
        return entities.map(e => this.toProps(e));
    }

    async revoke(id: string): Promise<void> {
        await this.repository.update(id, { isRevoked: true });
    }

    async revokeAllForUser(userId: string): Promise<void> {
        await this.repository.update({ userId }, { isRevoked: true });
    }

    private toProps(entity: RefreshTokenOrmEntity): RefreshTokenProps {
        return {
            id: entity.id,
            tokenHash: entity.tokenHash,
            userId: entity.userId,
            isRevoked: entity.isRevoked,
            expiresAt: entity.expiresAt,
            createdAt: entity.createdAt,
        };
    }
}
