/**
 * Create User Use Case
 * 
 * Application Layer - Caso de uso para criar novos usuários.
 * Supervisor cria qualquer perfil da empresa; gerente cria colaboradores da própria loja.
 */

import { randomUUID } from 'crypto';
import { User } from '../../../core/auth/entities/user.entity';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';
import { IUserRepository } from '../ports/user.repository';
import { IPasswordHasher } from '../ports/password-hasher';
import { UserAlreadyExistsError } from '../errors/user-already-exists.error';
import { ForbiddenActionError } from '../errors/forbidden-action.error';
import { InvalidUserDataError } from '../errors/invalid-user-data.error';

export interface CreateUserInput {
    name: string;
    cpf?: string | null;
    matricula?: string | null;
    password: string;
    role: UserRole;
    storeId?: string | null;
    createdBy: string;
}

export class CreateUserUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly passwordHasher: IPasswordHasher,
    ) { }

    async execute(input: CreateUserInput, currentUser: User): Promise<User> {
        // 1. Verificar se o usuário atual pode criar usuários
        if (!currentUser.canManageUsers()) {
            throw new ForbiddenActionError('Você não tem permissão para criar usuários');
        }

        if (!currentUser.canAssignRole(input.role)) {
            throw new ForbiddenActionError('Você não pode conceder este perfil');
        }

        if (input.storeId && !currentUser.canAccessStore(input.storeId)) {
            throw new ForbiddenActionError('Você não pode criar usuários em outra loja');
        }

        // 2a. Validar obrigatoriedade de CPF OU Matrícula
        if (!input.cpf && !input.matricula) {
            throw new InvalidUserDataError('É obrigatório informar o CPF ou a Matrícula.');
        }

        // 2b. Verificar duplicidade de CPF (apenas se informado)
        if (input.cpf) {
            const existingUser = await this.userRepository.findByCpf(input.cpf);
            if (existingUser) {
                throw new UserAlreadyExistsError(input.cpf);
            }
        }

        // 2c. Verificar duplicidade de Matrícula (apenas se informada)
        if (input.matricula) {
            const existingMatricula = await this.userRepository.existsByMatricula(input.matricula);
            if (existingMatricula) {
                throw new InvalidUserDataError(`Já existe um usuário com a matrícula: ${input.matricula}`);
            }
        }

        // 3. Hash da senha
        const passwordHash = await this.passwordHasher.hash(input.password);

        // 4. Criar entidade de usuário
        const user = User.create({
            id: randomUUID(),
            name: input.name,
            cpf: input.cpf,
            matricula: input.matricula ?? null,
            passwordHash,
            role: input.role,
            tenantId: currentUser.tenantId,
            // Supervisor não tem loja fixa. Nos outros perfis, sem loja informada,
            // vale a loja de quem está cadastrando.
            storeId: input.role === UserRole.SUPERVISOR
                ? null
                : (input.storeId || currentUser.storeId),
            active: true,
            createdBy: input.createdBy,
        });

        // 5. Persistir
        return this.userRepository.save(user);
    }
}
