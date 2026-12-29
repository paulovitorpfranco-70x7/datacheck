
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Batch } from '../../modules/products/entities/batch.entity';
import { IBatchRepository } from '../../domain/repositories/IBatchRepository';

@Injectable()
export class TypeOrmBatchRepository implements IBatchRepository {
    constructor(
        @InjectRepository(Batch)
        private readonly typeOrmRepo: Repository<Batch>,
    ) { }

    create(data: Partial<Batch>): Batch {
        return this.typeOrmRepo.create(data);
    }

    async save(batch: Batch): Promise<Batch> {
        return this.typeOrmRepo.save(batch);
    }

    async findOne(options: any): Promise<Batch | null> {
        return this.typeOrmRepo.findOne(options);
    }

    createQueryBuilder(alias: string) {
        return this.typeOrmRepo.createQueryBuilder(alias);
    }

    async count(options: any): Promise<number> {
        return this.typeOrmRepo.count(options);
    }

    async remove(batch: Batch): Promise<Batch> {
        return this.typeOrmRepo.remove(batch);
    }
}
