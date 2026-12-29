/**
 * Update User Use Case
 *
 * Application Layer - Caso de uso para atualizar usuários.
 */

import { User } from '../../../core/auth/entities/user.entity';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';
import { IUserRepository } from '../ports/user.repository';
import { IPasswordHasher } from '../ports/password-hasher';
import { UserNotFoundError } from '../errors/user-not-found.error';
import { ForbiddenActionError } from '../errors/forbidden-action.error';
import { InvalidUserDataError } from '../errors/invalid-user-data.error';

export interface UpdateUserInput {
    userId: string;
    name?: string;
    matricula?: string;
    role?: UserRole;
    storeId?: string;
    active?: boolean;
    newPassword?: string;
}

export class UpdateUserUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
        private readonly passwordHasher: IPasswordHasher,
    ) { }

    async execute(input: UpdateUserInput, currentUser: User): Promise<User> {
        if (!currentUser.canManageUsers()) {
            throw new ForbiddenActionError('Você não tem permissão para editar usuários');
        }

        const user = await this.userRepository.findById(currentUser.tenantId, input.userId);
        if (!user) {
            throw new UserNotFoundError(input.userId);
        }

        this.assertCanUpdate(input, user, currentUser);

        if (input.matricula && input.matricula !== user.matricula) {
            const exists = await this.userRepository.existsByMatricula(input.matricula);
            if (exists) {
                throw new InvalidUserDataError(`Matrícula ${input.matricula} já está em uso por outro usuário.`);
            }
        }

        const role = input.role ?? user.role;

        return this.userRepository.update(user.copyWith({
            name: input.name,
            matricula: input.matricula,
            role,
            // Supervisor atende todas as lojas, por isso não fica preso a uma
            storeId: role === UserRole.SUPERVISOR ? null : (input.storeId ?? user.storeId),
            active: input.active,
            passwordHash: input.newPassword
                ? await this.passwordHasher.hash(input.newPassword)
                : undefined,
        }));
    }

    private assertCanUpdate(input: UpdateUserInput, user: User, currentUser: User): void {
        const isSelf = user.id === currentUser.id;
        const changesRole = input.role !== undefined && input.role !== user.role;
        const changesStore = input.storeId !== undefined && input.storeId !== user.storeId;

        // No próprio cadastro, vale trocar nome, matrícula e senha; papel, loja e situação não.
        if (isSelf) {
            if (changesRole || changesStore || input.active === false) {
                throw new ForbiddenActionError('Você não pode mudar o próprio perfil, loja ou situação');
            }
            return;
        }

        if (!currentUser.canManageUser(user)) {
            throw new ForbiddenActionError('Você não pode editar este usuário');
        }

        if (changesRole && !currentUser.canAssignRole(input.role!)) {
            throw new ForbiddenActionError('Você não pode conceder este perfil');
        }

        if (changesStore && !currentUser.canAccessStore(input.storeId!)) {
            throw new ForbiddenActionError('Você não pode mover usuários para outra loja');
        }
    }
}
