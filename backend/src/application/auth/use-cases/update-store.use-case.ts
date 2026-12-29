import { Store } from '../../../core/auth/entities/store.entity';
import { StoreNotFoundError } from '../errors/store-not-found.error';
import { IStoreRepository } from '../ports/store.repository';

export interface UpdateStoreInput {
    id: string;
    tenantId: string;
    name?: string;
    active?: boolean;
}

export class UpdateStoreUseCase {
    constructor(
        private readonly storeRepository: IStoreRepository,
    ) { }

    async execute(input: UpdateStoreInput): Promise<Store> {
        const store = await this.storeRepository.findById(input.tenantId, input.id);

        if (!store) {
            throw new StoreNotFoundError();
        }

        const updatedStore = store.copyWith({
            name: input.name,
            active: input.active,
        });

        return this.storeRepository.update(updatedStore);
    }
}
