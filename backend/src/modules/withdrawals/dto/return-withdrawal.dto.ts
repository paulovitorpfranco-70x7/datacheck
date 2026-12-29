import { IsInt, IsDateString, IsString, Min, IsOptional } from 'class-validator';

export class ReturnWithdrawalDto {
    @IsDateString()
    returnedDate!: string; // ISO date string

    @IsInt()
    @Min(1)
    returnedQuantity!: number;

    @IsString()
    returnedBy!: string;

    @IsOptional()
    @IsString()
    returnReason?: string;
}
