/**
 * User Response DTO
 * 
 * Presentation Layer - Data Transfer Object para response de usuário.
 * Remove informações sensíveis como passwordHash.
 */

import { User } from '../../../core/auth/entities/user.entity';
import { UserRole, UserRoleLabels } from '../../../core/auth/value-objects/user-role.vo';

export class UserResponseDto {
    id: string;
    name: string;
    cpf: string | null;
    matricula: string | null;
    role: UserRole;
    roleLabel: string;
    storeId: string | null;
    active: boolean;
    createdAt: Date;

    constructor(user: User) {
        this.id = user.id;
        this.name = user.name;
        this.cpf = user.cpf;
        this.matricula = user.matricula;
        this.role = user.role;
        this.roleLabel = UserRoleLabels[user.role];
        this.storeId = user.storeId;
        this.active = user.active;
        this.createdAt = user.createdAt;
    }

    static fromEntity(user: User): UserResponseDto {
        return new UserResponseDto(user);
    }

    static fromEntities(users: User[]): UserResponseDto[] {
        return users.map(user => new UserResponseDto(user));
    }
}
