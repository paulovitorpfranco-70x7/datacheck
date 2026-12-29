import { IsUUID, IsInt, IsDateString, IsString, Min } from 'class-validator';

export class CreateWithdrawalDto {
    @IsUUID()
    batchId!: string;

    @IsInt()
    @Min(1)
    withdrawnQuantity!: number;

    @IsDateString()
    withdrawnDate!: string; // ISO date string

    @IsString()
    withdrawnBy!: string;

    @IsString()
    reason!: string;
}
