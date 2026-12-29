/**
 * User Entity - Domain Layer
 * 
 * Entidade de domínio POJO pura para sistema SaaS multi-tenant.
 * ZERO dependências externas (sem bcrypt, jwt, nestjs).
 * Contém apenas estado e regras de negócio puras.
 */

import { UserRole } from '../value-objects/user-role.vo';
import { InvalidUserScopeError } from '../errors/invalid-user-scope.error';

export interface UserProps {
    id: string;
    name: string;
    cpf?: string | null;
    matricula?: string | null;
    passwordHash: string;
    role: UserRole;
    tenantId: string | null;  // null apenas para system_admin
    storeId: string | null;   // null para system_admin e supervisor
    active?: boolean;
    createdBy?: string | null;
    createdAt?: Date;
    updatedAt?: Date;
}

export class User {
    public readonly id: string;
    public readonly name: string;
    public readonly cpf: string | null;
    public readonly matricula: string | null;
    public readonly passwordHash: string;
    public readonly role: UserRole;
    public readonly tenantId: string | null;
    public readonly storeId: string | null;
    public readonly active: boolean;
    public readonly createdBy: string | null;
    public readonly createdAt: Date;
    public readonly updatedAt: Date;

    private constructor(props: UserProps) {
        // Validar invariantes
        this.validateInvariants(props);

        this.id = props.id;
        this.name = props.name;
        this.cpf = props.cpf || null;
        this.matricula = props.matricula ?? null;
        this.passwordHash = props.passwordHash;
        this.role = props.role;
        this.tenantId = props.tenantId;
        this.storeId = props.storeId;
        this.active = props.active ?? true;
        this.createdBy = props.createdBy ?? null;
        this.createdAt = props.createdAt ?? new Date();
        this.updatedAt = props.updatedAt ?? new Date();
    }

    /**
     * Valida invariantes obrigatórios do modelo SaaS.
     */
    private validateInvariants(props: UserProps): void {
        const { role, tenantId, storeId } = props;

        // system_admin: tenantId = null, storeId = null
        if (role === UserRole.SYSTEM_ADMIN) {
            if (tenantId !== null || storeId !== null) {
                throw new InvalidUserScopeError(role, tenantId, storeId);
            }
        }

        // supervisor: tenantId != null, storeId = null
        if (role === UserRole.SUPERVISOR) {
            if (tenantId === null) {
                throw new InvalidUserScopeError(role, tenantId, storeId);
            }
            if (storeId !== null) {
                throw new InvalidUserScopeError(role, tenantId, storeId);
            }
        }

        // store_manager: tenantId != null, storeId != null
        if (role === UserRole.STORE_MANAGER) {
            if (tenantId === null || storeId === null) {
                throw new InvalidUserScopeError(role, tenantId, storeId);
            }
        }

        // employee: tenantId != null, storeId != null
        if (role === UserRole.EMPLOYEE) {
            if (tenantId === null || storeId === null) {
                throw new InvalidUserScopeError(role, tenantId, storeId);
            }
        }
    }

    /**
     * Factory method para criar uma nova instância de User.
     */
    static create(props: UserProps): User {
        return new User(props);
    }

    /**
     * Verifica se é system admin (suporte).
     */
    isSystemAdmin(): boolean {
        return this.role === UserRole.SYSTEM_ADMIN;
    }

    /**
     * Verifica se é supervisor (acesso a todas as lojas do tenant).
     */
    isSupervisor(): boolean {
        return this.role === UserRole.SUPERVISOR;
    }

    /**
     * Verifica se é gerente de loja.
     */
    isStoreManager(): boolean {
        return this.role === UserRole.STORE_MANAGER;
    }

    /**
     * Verifica se é colaborador.
     */
    isEmployee(): boolean {
        return this.role === UserRole.EMPLOYEE;
    }

    /**
     * Verifica se pode gerenciar usuários.
     */
    canManageUsers(): boolean {
        return this.isSystemAdmin() || this.isSupervisor() || this.isStoreManager();
    }

    /**
     * Papéis que este usuário pode dar a alguém.
     * Ninguém concede um papel acima do próprio, e o gerente só cadastra colaboradores.
     */
    canAssignRole(role: UserRole): boolean {
        if (this.isSystemAdmin()) {
            return true;
        }

        if (this.isSupervisor()) {
            return role !== UserRole.SYSTEM_ADMIN;
        }

        return this.isStoreManager() && role === UserRole.EMPLOYEE;
    }

    /**
     * Verifica se este usuário pode alterar o cadastro ou a senha de outro.
     *
     * - system_admin: qualquer usuário
     * - supervisor: usuários da própria empresa
     * - store_manager: colaboradores da própria loja
     */
    canManageUser(target: User): boolean {
        if (this.isSystemAdmin()) {
            return true;
        }

        if (target.tenantId !== this.tenantId || !this.canAssignRole(target.role)) {
            return false;
        }

        return this.isSupervisor() || target.storeId === this.storeId;
    }

    /**
     * Verifica se pode acessar uma loja específica.
     */
    canAccessStore(storeId: string): boolean {
        // system_admin pode acessar qualquer loja
        if (this.isSystemAdmin()) {
            return true;
        }

        // supervisor pode acessar qualquer loja do seu tenant
        if (this.isSupervisor()) {
            return true; // validação de tenant feita em camada superior
        }

        // store_manager e employee só acessam sua própria loja
        return this.storeId === storeId;
    }

    /**
     * Verifica se pode acessar um tenant específico.
     */
    canAccessTenant(tenantId: string): boolean {
        // system_admin pode acessar qualquer tenant
        if (this.isSystemAdmin()) {
            return true;
        }

        // outros usuários só acessam seu próprio tenant
        return this.tenantId === tenantId;
    }

    /**
     * Verifica se usuário está ativo.
     */
    isActive(): boolean {
        return this.active;
    }

    /**
     * Cria uma cópia do usuário com propriedades atualizadas.
     */
    copyWith(props: Partial<UserProps>): User {
        return User.create({
            id: props.id ?? this.id,
            name: props.name ?? this.name,
            cpf: props.cpf !== undefined ? props.cpf : this.cpf,
            matricula: props.matricula !== undefined ? props.matricula : this.matricula,
            passwordHash: props.passwordHash ?? this.passwordHash,
            role: props.role ?? this.role,
            tenantId: props.tenantId !== undefined ? props.tenantId : this.tenantId,
            storeId: props.storeId !== undefined ? props.storeId : this.storeId,
            active: props.active ?? this.active,
            createdBy: props.createdBy !== undefined ? props.createdBy : this.createdBy,
            createdAt: props.createdAt ?? this.createdAt,
            updatedAt: new Date(),
        });
    }
}
