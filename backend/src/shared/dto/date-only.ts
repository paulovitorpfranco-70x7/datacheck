import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsDateString } from 'class-validator';

/**
 * Data sem hora, no formato yyyy-MM-dd.
 *
 * Fica como texto do começo ao fim. Convertida em Date, a validade mudaria de
 * dia conforme o fuso do servidor.
 */
export function IsDateOnly() {
    return applyDecorators(
        Transform(({ value }) => (typeof value === 'string' ? value.slice(0, 10) : value)),
        IsDateString({ strict: true }, { message: '$property deve ser uma data no formato AAAA-MM-DD' }),
    );
}
