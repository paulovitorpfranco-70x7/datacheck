import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Matches, Min } from 'class-validator';

export const STOCK_CURVES = ['A', 'B', 'C'] as const;
export type StockCurve = (typeof STOCK_CURVES)[number];

export class CreateProductDto {
    @ApiProperty({ example: '2000000000015' })
    @Matches(/^\d{8,13}$/, { message: 'EAN deve ter de 8 a 13 números' })
    ean!: string;

    @ApiProperty({ example: 'Dipirona 500mg 10 comprimidos' })
    @IsString()
    @Length(2, 255, { message: 'Descrição deve ter entre 2 e 255 caracteres' })
    description!: string;

    @ApiPropertyOptional({ example: 4.5 })
    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 4 })
    @Min(0, { message: 'Custo não pode ser negativo' })
    averageCost?: number;

    @ApiPropertyOptional({ enum: STOCK_CURVES })
    @IsOptional()
    @IsIn(STOCK_CURVES)
    stockCurve?: StockCurve;

    @ApiPropertyOptional({ example: 10 })
    @IsOptional()
    @IsInt()
    @Min(1)
    unitsPerPackage?: number;
}

export class UpdateProductDto extends PartialType(CreateProductDto) { }
