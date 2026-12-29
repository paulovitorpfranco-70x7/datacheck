import { IsNumber, IsDateString, IsOptional, IsString, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateBatchDto {
    @ApiPropertyOptional({ example: 100 })
    @IsOptional()
    @IsNumber()
    @Min(0)
    quantity?: number;

    @ApiPropertyOptional({ example: '2025-12-31' })
    @IsOptional()
    @IsDateString()
    expirationDate?: string;

    @ApiPropertyOptional({ example: 'LOTE-REFRESCO' })
    @IsOptional()
    @IsString()
    batchNumber?: string;
}
