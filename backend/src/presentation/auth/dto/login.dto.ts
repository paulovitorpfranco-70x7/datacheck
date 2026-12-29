/**
 * Login DTO
 * 
 * Presentation Layer - Data Transfer Object para login.
 * Aceita matrícula ou CPF como identificador.
 */

import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
    @IsNotEmpty({ message: 'Matrícula ou CPF é obrigatório' })
    @IsString()
    identifier!: string;

    @IsNotEmpty({ message: 'Senha é obrigatória' })
    @IsString()
    password!: string;
}
