/**
 * Bcrypt Password Hasher
 * 
 * Infrastructure Layer - Implementação do IPasswordHasher usando bcrypt.
 * Pode ser substituído por argon2 ou outro algoritmo sem afetar domínio.
 */

import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { IPasswordHasher } from '../../../application/auth/ports/password-hasher';

@Injectable()
export class BcryptPasswordHasher implements IPasswordHasher {
    private readonly SALT_ROUNDS = 10;

    async hash(plainPassword: string): Promise<string> {
        return bcrypt.hash(plainPassword, this.SALT_ROUNDS);
    }

    async compare(plainPassword: string, hashedPassword: string): Promise<boolean> {
        return bcrypt.compare(plainPassword, hashedPassword);
    }
}
