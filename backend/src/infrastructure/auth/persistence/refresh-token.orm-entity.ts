/**
 * Refresh Token ORM Entity
 * 
 * Infrastructure Layer - Entidade do TypeORM para persistência de refresh tokens.
 */

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { UserOrmEntity } from './user.orm-entity';

@Entity('refresh_tokens')
export class RefreshTokenOrmEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 255 })
    tokenHash!: string; // Armazenamos apenas o hash por segurança

    @Column({ type: 'uuid', name: 'user_id' })
    userId!: string;

    @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user!: UserOrmEntity;

    @Column({ type: 'boolean', default: false, name: 'is_revoked' })
    isRevoked!: boolean;

    @Column({ type: 'timestamp', name: 'expires_at' })
    expiresAt!: Date;

    @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;
}
