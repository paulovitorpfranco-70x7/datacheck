import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Withdrawal } from './entities/withdrawal.entity';
import { Batch } from '../products/entities/batch.entity';
import { WithdrawalsService } from './services/withdrawals.service';
import { WithdrawalsController } from './controllers/withdrawals.controller';
import { TypeOrmWithdrawalRepository } from '../../infrastructure/repositories/TypeOrmWithdrawalRepository';

@Module({
    imports: [
        TypeOrmModule.forFeature([Withdrawal, Batch])
    ],
    controllers: [WithdrawalsController],
    providers: [
        WithdrawalsService,
        {
            provide: 'IWithdrawalRepository',
            useClass: TypeOrmWithdrawalRepository
        }
    ],
    exports: [WithdrawalsService]
})
export class WithdrawalsModule { }
