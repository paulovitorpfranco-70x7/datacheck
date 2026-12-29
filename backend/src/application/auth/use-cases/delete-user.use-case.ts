import { Injectable } from '@nestjs/common';
import { IUserRepository } from '../ports/user.repository';
import { User } from '../../../core/auth/entities/user.entity';
import { ForbiddenActionError } from '../errors/forbidden-action.error';
import { UserNotFoundError } from '../errors/user-not-found.error';
import { UserRole } from '../../../core/auth/value-objects/user-role.vo';

@Injectable()
export class DeleteUserUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
    ) { }

    async execute(userIdToDelete: string, currentUser: User): Promise<void> {
        // 1. Autorização: Apenas SYSTEM_ADMIN e SUPERVISOR podem excluir
        if (![UserRole.SYSTEM_ADMIN, UserRole.SUPERVISOR].includes(currentUser.role)) {
            throw new ForbiddenActionError('Apenas supervisores podem excluir usuários');
        }

        // 2. Não pode excluir a si mesmo
        if (userIdToDelete === currentUser.id) {
            throw new ForbiddenActionError('Você não pode excluir seu próprio usuário');
        }

        // 3. Verifica se o usuário existe e pertence ao mesmo tenant (se não for admin)
        const userToDelete = await this.userRepository.findById(currentUser.tenantId, userIdToDelete);

        if (!userToDelete) {
            // Mesma resposta para inexistente e para usuário de outra empresa
            throw new UserNotFoundError(userIdToDelete);
        }

        if (!currentUser.canManageUser(userToDelete)) {
            throw new ForbiddenActionError('Você não pode excluir este usuário');
        }

        // 4. Executa Hard Delete
        await this.userRepository.delete(userIdToDelete);
    }
}
