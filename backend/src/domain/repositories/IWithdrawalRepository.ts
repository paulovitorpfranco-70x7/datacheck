
import { SelectQueryBuilder } from 'typeorm';
import { Withdrawal } from '../../modules/withdrawals/entities/withdrawal.entity';

export interface IWithdrawalRepository {
    create(data: Partial<Withdrawal>): Withdrawal;
    save(withdrawal: Withdrawal): Promise<Withdrawal>;
    findOne(options: any): Promise<Withdrawal | null>;
    findAll(options: any): Promise<Withdrawal[]>;
    createQueryBuilder(alias: string): SelectQueryBuilder<Withdrawal>;
}
