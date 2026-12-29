import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindManyOptions, FindOneOptions, Repository } from 'typeorm';
import { Batch } from '../../modules/products/entities/batch.entity';
import { Withdrawal } from '../../modules/withdrawals/entities/withdrawal.entity';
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

    async findOne(options: FindOneOptions<Batch>): Promise<Batch | null> {
        return this.typeOrmRepo.findOne(options);
    }

    createQueryBuilder(alias: string) {
        return this.typeOrmRepo.createQueryBuilder(alias);
    }

    async count(options: FindManyOptions<Batch>): Promise<number> {
        return this.typeOrmRepo.count(options);
    }

    async findLastReturnDates(batchIds: string[]): Promise<Map<string, string>> {
        if (batchIds.length === 0) return new Map();

        const rows: { batchId: string; date: string }[] = await this.typeOrmRepo.manager
            .createQueryBuilder(Withdrawal, 'withdrawal')
            .select('withdrawal.batchId', 'batchId')
            .addSelect("TO_CHAR(MAX(withdrawal.returnedDate), 'YYYY-MM-DD')", 'date')
            .where('withdrawal.batchId IN (:...batchIds)', { batchIds })
            .andWhere("withdrawal.status = 'returned'")
            .groupBy('withdrawal.batchId')
            .getRawMany();

        return new Map(rows.map(({ batchId, date }) => [batchId, date]));
    }

    async remove(batch: Batch): Promise<Batch> {
        return this.typeOrmRepo.remove(batch);
    }
}
