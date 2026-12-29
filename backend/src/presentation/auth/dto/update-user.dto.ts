/**
 * Update User DTO
 * 
 * Presentation Layer - Data Transfer Object para atualizar usuário.
 */

import { IsOptional, IsString, IsEnum, IsBoolean, IsUUID, Length, MinLength } from 'class-validator';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';

export class UpdateUserDto {
    @IsOptional()
    @IsString()
    @Length(3, 100, { message: 'Nome deve ter entre 3 e 100 caracteres' })
    name?: string;

    @IsOptional()
    @IsString()
    matricula?: string;

    @IsOptional()
    @IsEnum(UserRole, { message: 'Perfil inválido' })
    role?: UserRole;

    @IsOptional()
    @IsBoolean()
    active?: boolean;

    @IsOptional()
    @IsString()
    @MinLength(8, { message: 'A senha deve ter pelo menos 8 caracteres' })
    newPassword?: string;

    @IsOptional()
    @IsUUID(undefined, { message: 'Loja inválida' })
    storeId?: string;
}
