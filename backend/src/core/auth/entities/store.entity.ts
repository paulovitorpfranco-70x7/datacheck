/**
 * Store Entity - Domain Layer
 * 
 * Representa uma loja dentro de uma empresa (tenant).
 * POJO puro, sem dependências externas.
 * 
 * REGRA DE ATIVAÇÃO (a ser implementada em fases futuras):
 * - Se store.active === false, usuários desta loja não podem acessar o sistema.
 * - Validação deve ocorrer em Guards/Use Cases, não aqui.
 */

export interface StoreProps {
    id: string;
    name: string;
    tenantId: string;
    active?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export class Store {
    public readonly id: string;
    public readonly name: string;
    public readonly tenantId: string;
    public readonly active: boolean;
    public readonly createdAt: Date;
    public readonly updatedAt: Date;

    private constructor(props: StoreProps) {
        this.id = props.id;
        this.name = props.name;
        this.tenantId = props.tenantId;
        this.active = props.active ?? true;
        this.createdAt = props.createdAt ?? new Date();
        this.updatedAt = props.updatedAt ?? new Date();
    }

    static create(props: StoreProps): Store {
        return new Store(props);
    }

    isActive(): boolean {
        return this.active;
    }

    belongsToTenant(tenantId: string): boolean {
        return this.tenantId === tenantId;
    }

    copyWith(props: Partial<StoreProps>): Store {
        return Store.create({
            id: props.id ?? this.id,
            name: props.name ?? this.name,
            tenantId: props.tenantId ?? this.tenantId,
            active: props.active ?? this.active,
            createdAt: props.createdAt ?? this.createdAt,
            updatedAt: new Date(),
        });
    }
}
