import { format, isValid, parse, type Locale } from 'date-fns';

/**
 * Datas sem hora (validade, retirada, devolução) viajam como "yyyy-MM-dd".
 *
 * `new Date("2030-12-31")` é meia-noite em UTC, que no Brasil ainda é dia 30.
 * Por isso a leitura é feita aqui, no fuso de quem usa.
 */
export function parseDateOnly(value: string): Date {
    return parse(value.slice(0, 10), 'yyyy-MM-dd', new Date(2000, 0, 1));
}

export function toDateOnly(date: Date): string {
    return format(date, 'yyyy-MM-dd');
}

export function formatDate(value: string, pattern = 'dd/MM/yyyy', options?: { locale?: Locale }): string {
    const date = parseDateOnly(value);
    return isValid(date) ? format(date, pattern, options) : '-';
}
