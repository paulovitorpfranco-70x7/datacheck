/**
 * User ORM Entity
 * 
 * Infrastructure Layer - Entidade do TypeORM.
 * Separada da entidade de domínio (core/auth/entities/user.entity.ts).
 */

import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';

@Entity('users')
export class UserOrmEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 100 })
    name!: string;

    @Column({ type: 'varchar', length: 14, nullable: true, unique: true })
    cpf!: string | null;

    @Column({ type: 'varchar', length: 50, nullable: true, unique: true })
    matricula!: string | null;

    @Column({ type: 'varchar', length: 255, name: 'passwordHash' })
    passwordHash!: string;

    @Column({ type: 'varchar', length: 20, default: 'employee' })
    role!: string;

    @Column({ type: 'uuid', name: 'tenant_id', nullable: true })
    tenantId!: string | null;

    @Column({ type: 'uuid', name: 'store_id', nullable: true })
    storeId!: string | null;

    @Column({ type: 'boolean', default: true })
    active!: boolean;

    @Column({ type: 'uuid', nullable: true, name: 'createdBy' })
    createdBy!: string | null;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
