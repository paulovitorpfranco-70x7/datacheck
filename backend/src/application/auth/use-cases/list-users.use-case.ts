/**
 * List Users Use Case
 * 
 * Application Layer - Lista usuários com filtro de tenant.
 */

import { User } from '../../../core/auth/entities/user.entity';
import { IUserRepository } from '../ports/user.repository';

export class ListUsersUseCase {
    constructor(
        private readonly userRepository: IUserRepository,
    ) { }

    /**
     * Lista usuários da empresa.
     * Com storeId (gerente), só os da loja. system_admin (tenantId=null) vê todos.
     */
    async execute(tenantId: string | null, storeId: string | null = null): Promise<User[]> {
        return this.userRepository.findAll(tenantId, storeId);
    }
}
