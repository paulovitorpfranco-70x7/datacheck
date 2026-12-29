/**
 * User Repository Interface (Port)
 * 
 * Application Layer - Define o contrato para persistência de usuários.
 * Implementação fica na Infrastructure Layer.
 * 
 * FASE 3: Métodos com filtro de tenant para isolamento multi-tenant.
 */

import { User } from '../../../core/auth/entities/user.entity';

export interface IUserRepository {
    // Métodos SEM filtro de tenant (usados apenas no login)
    findByCpf(cpf: string): Promise<User | null>;
    findByMatricula(matricula: string): Promise<User | null>;

    // Métodos COM filtro de tenant (isolamento obrigatório)
    findById(tenantId: string | null, id: string): Promise<User | null>;
    findAll(tenantId: string | null, storeId?: string | null): Promise<User[]>;

    save(user: User): Promise<User>;
    update(user: User): Promise<User>;
    delete(id: string): Promise<void>; // Hard Delete
    softDelete(id: string): Promise<void>; // Soft Delete
    existsByCpf(cpf: string): Promise<boolean>;
    existsByMatricula(matricula: string): Promise<boolean>;
}

export const USER_REPOSITORY = Symbol('IUserRepository');
