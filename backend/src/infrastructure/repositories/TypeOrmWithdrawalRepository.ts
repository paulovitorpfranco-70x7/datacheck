import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindManyOptions, FindOneOptions, Repository } from 'typeorm';
import { Withdrawal } from '../../modules/withdrawals/entities/withdrawal.entity';
import { IWithdrawalRepository } from '../../domain/repositories/IWithdrawalRepository';

@Injectable()
export class TypeOrmWithdrawalRepository implements IWithdrawalRepository {
    constructor(
        @InjectRepository(Withdrawal)
        private readonly typeOrmRepo: Repository<Withdrawal>,
    ) { }

    create(data: Partial<Withdrawal>): Withdrawal {
        return this.typeOrmRepo.create(data);
    }

    async save(withdrawal: Withdrawal): Promise<Withdrawal> {
        return this.typeOrmRepo.save(withdrawal);
    }

    async findOne(options: FindOneOptions<Withdrawal>): Promise<Withdrawal | null> {
        return this.typeOrmRepo.findOne(options);
    }

    async findAll(options: FindManyOptions<Withdrawal>): Promise<Withdrawal[]> {
        return this.typeOrmRepo.find(options);
    }

    createQueryBuilder(alias: string) {
        return this.typeOrmRepo.createQueryBuilder(alias);
    }
}
