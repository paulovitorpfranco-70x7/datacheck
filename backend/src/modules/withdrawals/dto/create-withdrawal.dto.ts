import { IsUUID, IsInt, IsString, Min } from 'class-validator';
import { IsDateOnly } from '../../../shared/dto/date-only';

export class CreateWithdrawalDto {
    @IsUUID()
    batchId!: string;

    @IsInt()
    @Min(1)
    withdrawnQuantity!: number;

    @IsDateOnly()
    withdrawnDate!: string;

    @IsString()
    reason!: string;
}
