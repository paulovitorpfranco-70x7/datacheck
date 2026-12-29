import { IsInt, IsString, Min, IsOptional } from 'class-validator';
import { IsDateOnly } from '../../../shared/dto/date-only';

export class ReturnWithdrawalDto {
    @IsDateOnly()
    returnedDate!: string;

    @IsInt()
    @Min(1)
    returnedQuantity!: number;

    @IsOptional()
    @IsString()
    returnReason?: string;
}
