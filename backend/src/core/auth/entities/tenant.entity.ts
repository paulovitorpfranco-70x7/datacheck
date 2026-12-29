/**
 * Tenant Entity - Domain Layer
 * 
 * Representa uma empresa no sistema SaaS.
 * POJO puro, sem dependências externas.
 * 
 * REGRA DE ATIVAÇÃO (a ser implementada em fases futuras):
 * - Se tenant.active === false, nenhum usuário deste tenant pode acessar o sistema.
 * - Validação deve ocorrer em Guards/Use Cases, não aqui.
 */

export interface TenantProps {
    id: string;
    name: string;
    active?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export class Tenant {
    public readonly id: string;
    public readonly name: string;
    public readonly active: boolean;
    public readonly createdAt: Date;
    public readonly updatedAt: Date;

    private constructor(props: TenantProps) {
        this.id = props.id;
        this.name = props.name;
        this.active = props.active ?? true;
        this.createdAt = props.createdAt ?? new Date();
        this.updatedAt = props.updatedAt ?? new Date();
    }

    static create(props: TenantProps): Tenant {
        return new Tenant(props);
    }

    isActive(): boolean {
        return this.active;
    }

    copyWith(props: Partial<TenantProps>): Tenant {
        return Tenant.create({
            id: props.id ?? this.id,
            name: props.name ?? this.name,
            active: props.active ?? this.active,
            createdAt: props.createdAt ?? this.createdAt,
            updatedAt: new Date(),
        });
    }
}
