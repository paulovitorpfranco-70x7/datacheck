import { FindManyOptions, FindOneOptions, SelectQueryBuilder } from 'typeorm';
import { Batch } from '../../modules/products/entities/batch.entity';

export interface IBatchRepository {
    create(data: Partial<Batch>): Batch;
    save(batch: Batch): Promise<Batch>;
    findOne(options: FindOneOptions<Batch>): Promise<Batch | null>;
    createQueryBuilder(alias: string): SelectQueryBuilder<Batch>;
    count(options: FindManyOptions<Batch>): Promise<number>;
    /** Última devolução à venda de cada lote, como yyyy-MM-dd */
    findLastReturnDates(batchIds: string[]): Promise<Map<string, string>>;
    remove(batch: Batch): Promise<Batch>;
}
