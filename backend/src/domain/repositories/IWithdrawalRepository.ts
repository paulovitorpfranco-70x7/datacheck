import { FindManyOptions, FindOneOptions, SelectQueryBuilder } from 'typeorm';
import { Withdrawal } from '../../modules/withdrawals/entities/withdrawal.entity';

export interface IWithdrawalRepository {
    create(data: Partial<Withdrawal>): Withdrawal;
    save(withdrawal: Withdrawal): Promise<Withdrawal>;
    findOne(options: FindOneOptions<Withdrawal>): Promise<Withdrawal | null>;
    findAll(options: FindManyOptions<Withdrawal>): Promise<Withdrawal[]>;
    createQueryBuilder(alias: string): SelectQueryBuilder<Withdrawal>;
}
