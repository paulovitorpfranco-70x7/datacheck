import { Store } from '../../../core/auth/entities/store.entity';

export interface IStoreRepository {
    create(store: Store): Promise<Store>;
    findAll(tenantId: string): Promise<Store[]>;
    findById(tenantId: string, id: string): Promise<Store | null>;
    update(store: Store): Promise<Store>;
}

export const STORE_REPOSITORY = Symbol('IStoreRepository');
