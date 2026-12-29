/**
 * Password Hasher Interface (Port)
 * 
 * Application Layer - Define o contrato para hash de senhas.
 * Implementação (bcrypt, argon2, etc) fica na Infrastructure Layer.
 */

export interface IPasswordHasher {
    hash(plainPassword: string): Promise<string>;
    compare(plainPassword: string, hashedPassword: string): Promise<boolean>;
}

export const PASSWORD_HASHER = Symbol('IPasswordHasher');
