import { IsBoolean, IsOptional, IsString, Length } from 'class-validator';

export class CreateStoreDto {
    @IsString()
    @Length(2, 100, { message: 'Nome da loja deve ter entre 2 e 100 caracteres' })
    name!: string;
}

export class UpdateStoreDto {
    @IsOptional()
    @IsString()
    @Length(2, 100, { message: 'Nome da loja deve ter entre 2 e 100 caracteres' })
    name?: string;

    @IsOptional()
    @IsBoolean()
    active?: boolean;
}
