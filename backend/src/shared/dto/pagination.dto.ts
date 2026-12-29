import { IsOptional, IsInt, Min, Max, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class PaginationDto {
    @ApiPropertyOptional({ minimum: 1, default: 1, description: 'Número da página (inicia em 1)' })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @IsOptional()
    page?: number = 1;

    @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 10, description: 'Itens por página' })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    @IsOptional()
    limit?: number = 10;

    // Campos opcionais para evitar erro 400 do ValidationPipe (whitelist)
    @IsOptional()
    @IsString()
    status?: string;

    @IsOptional()
    @IsString()
    curve?: string;

    @IsOptional()
    @IsString()
    startDate?: string;

    @IsOptional()
    @IsString()
    endDate?: string;

    @IsOptional()
    @IsString()
    isExternal?: string;
}
