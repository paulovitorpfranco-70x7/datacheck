/**
 * User Mapper
 * 
 * Infrastructure Layer - Converte entre ORM Entity e Domain Entity.
 */

import { User } from '../../../core/auth/entities/user.entity';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';
import { UserOrmEntity } from './user.orm-entity';

export class UserMapper {
    /**
     * Converte ORM Entity para Domain Entity
     */
    static toDomain(ormEntity: UserOrmEntity): User {
        return User.create({
            id: ormEntity.id,
            name: ormEntity.name,
            cpf: ormEntity.cpf,
            matricula: ormEntity.matricula,
            passwordHash: ormEntity.passwordHash,
            role: ormEntity.role as UserRole,
            tenantId: ormEntity.tenantId,
            storeId: ormEntity.storeId,
            active: ormEntity.active,
            createdBy: ormEntity.createdBy,
            createdAt: ormEntity.createdAt,
            updatedAt: ormEntity.updatedAt,
        });
    }

    /**
     * Converte Domain Entity para ORM Entity
     */
    static toOrmEntity(user: User): UserOrmEntity {
        const ormEntity = new UserOrmEntity();
        ormEntity.id = user.id;
        ormEntity.name = user.name;
        ormEntity.cpf = user.cpf || null; // Explicit null if undefined
        ormEntity.matricula = user.matricula || null;
        ormEntity.passwordHash = user.passwordHash;
        ormEntity.role = user.role;
        ormEntity.tenantId = user.tenantId;
        ormEntity.storeId = user.storeId;
        ormEntity.active = user.active;
        ormEntity.createdBy = user.createdBy;
        ormEntity.createdAt = user.createdAt;
        ormEntity.updatedAt = user.updatedAt;
        return ormEntity;
    }
}
