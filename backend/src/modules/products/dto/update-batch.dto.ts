import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { IsDateOnly } from '../../../shared/dto/date-only';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateBatchDto {
    @ApiPropertyOptional({ example: 100 })
    @IsOptional()
    @IsNumber()
    @Min(0)
    quantity?: number;

    @ApiPropertyOptional({ example: '2025-12-31' })
    @IsOptional()
    @IsDateOnly()
    expirationDate?: string;

    @ApiPropertyOptional({ example: 'LOTE-REFRESCO' })
    @IsOptional()
    @IsString()
    batchNumber?: string;
}
