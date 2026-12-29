/**
 * Create User DTO
 * 
 * Presentation Layer - Data Transfer Object para criar usuário.
 */

import { IsNotEmpty, IsString, IsEnum, IsOptional, IsUUID, Length, MinLength } from 'class-validator';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';

export class CreateUserDto {
    @IsNotEmpty({ message: 'Nome é obrigatório' })
    @IsString()
    @Length(3, 100, { message: 'Nome deve ter entre 3 e 100 caracteres' })
    name!: string;

    @IsOptional()
    @IsString()
    @Length(11, 14, { message: 'CPF deve ter 11 a 14 caracteres' })
    cpf?: string;

    @IsOptional()
    @IsString()
    matricula?: string;

    @IsNotEmpty({ message: 'Senha é obrigatória' })
    @IsString()
    @MinLength(8, { message: 'A senha deve ter pelo menos 8 caracteres' })
    password!: string;

    @IsNotEmpty({ message: 'Perfil é obrigatório' })
    @IsEnum(UserRole, { message: 'Perfil inválido' })
    role!: UserRole;

    @IsOptional()
    @IsUUID(undefined, { message: 'Loja inválida' })
    storeId?: string;
}
