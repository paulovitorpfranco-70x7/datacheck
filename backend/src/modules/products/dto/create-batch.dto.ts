import { IsNotEmpty, IsString, IsNumber, IsOptional, Min, IsBoolean } from 'class-validator';
import { IsDateOnly } from '../../../shared/dto/date-only';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBatchDto {
    @ApiProperty({ example: '7891234567890', description: 'EAN do produto' })
    @IsNotEmpty({ message: 'EAN é obrigatório' })
    @IsString()
    ean: string;

    @ApiProperty({ example: 100, description: 'Quantidade no lote' })
    @IsNotEmpty({ message: 'Quantidade é obrigatória' })
    @IsNumber()
    @Min(0, { message: 'Quantidade não pode ser negativa' })
    quantity: number;

    @ApiProperty({ example: '2025-12-31', description: 'Data de validade (YYYY-MM-DD)' })
    @IsNotEmpty({ message: 'Data de validade é obrigatória' })
    @IsDateOnly()
    expirationDate: string;

    @ApiProperty({ example: 'LOTE-001', required: false, description: 'Número de lote interno' })
    @IsOptional()
    @IsString()
    batchNumber?: string;

    @ApiProperty({ example: true, required: false, description: 'Se o lote é de outra filial' })
    @IsOptional()
    @IsBoolean()
    isExternal?: boolean;

    @ApiProperty({ example: '2025-02-08', required: false, description: 'Data de chegada do lote externo' })
    @IsOptional()
    @IsDateOnly()
    arrivalDate?: string;

    @ApiProperty({ example: 'Filial Centro', required: false, description: 'Nome da loja de origem' })
    @IsOptional()
    @IsString()
    originStoreName?: string;
}
