import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Store } from '../../../core/auth/entities/store.entity';
import { IStoreRepository } from '../../../application/auth/ports/store.repository';
import { StoreOrmEntity } from './store.orm-entity';

@Injectable()
export class StoreRepositoryImpl implements IStoreRepository {
    constructor(
        @InjectRepository(StoreOrmEntity)
        private readonly ormRepository: Repository<StoreOrmEntity>,
    ) { }

    async create(store: Store): Promise<Store> {
        const ormEntity = this.ormRepository.create({
            id: store.id,
            name: store.name,
            tenantId: store.tenantId,
            active: store.active,
            createdAt: store.createdAt,
            updatedAt: store.updatedAt,
        });

        await this.ormRepository.save(ormEntity);
        return store;
    }

    async findAll(tenantId: string): Promise<Store[]> {
        const ormEntities = await this.ormRepository.find({
            where: { tenantId },
            order: { name: 'ASC' },
        });

        return ormEntities.map(entity => Store.create({
            id: entity.id,
            name: entity.name,
            tenantId: entity.tenantId,
            active: entity.active,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt,
        }));
    }

    async findById(tenantId: string, id: string): Promise<Store | null> {
        const entity = await this.ormRepository.findOne({
            where: { id, tenantId },
        });

        if (!entity) return null;

        return Store.create({
            id: entity.id,
            name: entity.name,
            tenantId: entity.tenantId,
            active: entity.active,
            createdAt: entity.createdAt,
            updatedAt: entity.updatedAt,
        });
    }

    async update(store: Store): Promise<Store> {
        const ormEntity = await this.ormRepository.findOne({
            where: { id: store.id, tenantId: store.tenantId }
        });

        if (!ormEntity) {
            throw new Error('Loja não encontrada');
        }

        ormEntity.name = store.name;
        ormEntity.active = store.active;
        ormEntity.updatedAt = new Date();

        await this.ormRepository.save(ormEntity);
        return store;
    }
}
