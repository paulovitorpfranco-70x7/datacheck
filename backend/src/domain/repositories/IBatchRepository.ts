
import { SelectQueryBuilder } from 'typeorm';
import { Batch } from '../../modules/products/entities/batch.entity';

export interface IBatchRepository {
    create(data: Partial<Batch>): Batch;
    save(batch: Batch): Promise<Batch>;
    findOne(options: any): Promise<Batch | null>;
    createQueryBuilder(alias: string): SelectQueryBuilder<Batch>;
    count(options: any): Promise<number>;
    remove(batch: Batch): Promise<Batch>;
}
