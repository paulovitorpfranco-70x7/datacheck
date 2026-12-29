/**
 * User Repository Implementation
 * 
 * Infrastructure Layer - Implementação do IUserRepository usando TypeORM.
 * 
 * FASE 3: Filtros de tenant aplicados em queries de listagem/busca.
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { User } from '../../../core/auth/entities/user.entity';
import { IUserRepository } from '../../../application/auth/ports/user.repository';
import { UserOrmEntity } from './user.orm-entity';
import { UserMapper } from './user.mapper';

@Injectable()
export class UserRepositoryImpl implements IUserRepository {
    constructor(
        @InjectRepository(UserOrmEntity)
        private readonly ormRepository: Repository<UserOrmEntity>,
    ) { }

    /**
     * Busca por CPF (usado apenas no login - SEM filtro de tenant)
     */
    async findByCpf(cpf: string): Promise<User | null> {
        const ormEntity = await this.ormRepository.findOne({ where: { cpf } });
        return ormEntity ? UserMapper.toDomain(ormEntity) : null;
    }

    /**
     * Busca por ID COM filtro de tenant.
     * System_admin (tenantId=null) pode buscar qualquer usuário.
     */
    async findById(tenantId: string | null, id: string): Promise<User | null> {
        const where: FindOptionsWhere<UserOrmEntity> = { id };

        // Se não for system_admin, filtrar por tenant
        if (tenantId !== null) {
            where.tenantId = tenantId;
        }

        const ormEntity = await this.ormRepository.findOne({ where });
        return ormEntity ? UserMapper.toDomain(ormEntity) : null;
    }

    /**
     * Lista todos os usuários COM filtro de tenant.
     * System_admin (tenantId=null) vê todos, outros veem apenas seu tenant.
     */
    async findAll(tenantId: string | null, storeId: string | null = null): Promise<User[]> {
        const where: FindOptionsWhere<UserOrmEntity> = {};

        // Se não for system_admin, filtrar por tenant
        if (tenantId !== null) {
            where.tenantId = tenantId;
        }

        if (storeId !== null) {
            where.storeId = storeId;
        }

        const ormEntities = await this.ormRepository.find({
            where,
            order: { createdAt: 'DESC' },
        });
        return ormEntities.map(UserMapper.toDomain);
    }

    async save(user: User): Promise<User> {
        const ormEntity = UserMapper.toOrmEntity(user);
        const saved = await this.ormRepository.save(ormEntity);
        return UserMapper.toDomain(saved);
    }

    async update(user: User): Promise<User> {
        const ormEntity = UserMapper.toOrmEntity(user);
        await this.ormRepository.update(user.id, ormEntity);
        return user;
    }

    async delete(id: string): Promise<void> {
        await this.ormRepository.delete(id);
    }

    async softDelete(id: string): Promise<void> {
        await this.ormRepository.update(id, { active: false });
    }

    async existsByCpf(cpf: string): Promise<boolean> {
        const count = await this.ormRepository.count({ where: { cpf } });
        return count > 0;
    }

    /**
     * Busca por Matrícula (usado no login - SEM filtro de tenant)
     */
    async findByMatricula(matricula: string): Promise<User | null> {
        const ormEntity = await this.ormRepository.findOne({ where: { matricula } });
        return ormEntity ? UserMapper.toDomain(ormEntity) : null;
    }

    async existsByMatricula(matricula: string): Promise<boolean> {
        const count = await this.ormRepository.count({ where: { matricula } });
        return count > 0;
    }
}
