import { Store } from '../../../core/auth/entities/store.entity';
import { IStoreRepository } from '../ports/store.repository';

export class ListStoresUseCase {
    constructor(
        private readonly storeRepository: IStoreRepository,
    ) { }

    async execute(tenantId: string): Promise<Store[]> {
        return this.storeRepository.findAll(tenantId);
    }
}
