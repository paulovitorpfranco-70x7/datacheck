import { randomUUID } from 'crypto';
import { Store } from '../../../core/auth/entities/store.entity';
import { IStoreRepository } from '../ports/store.repository';

export interface CreateStoreInput {
    name: string;
    tenantId: string;
}

export class CreateStoreUseCase {
    constructor(
        private readonly storeRepository: IStoreRepository,
    ) { }

    async execute(input: CreateStoreInput): Promise<Store> {
        const store = Store.create({
            id: randomUUID(),
            name: input.name,
            tenantId: input.tenantId,
            active: true,
        });

        return this.storeRepository.create(store);
    }
}
