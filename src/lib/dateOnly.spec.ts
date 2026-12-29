import { describe, expect, it } from 'vitest';
import { formatDate, parseDateOnly, toDateOnly } from './dateOnly';

describe('datas sem hora', () => {
    it('não perde um dia no fuso do Brasil', () => {
        expect(new Date().getTimezoneOffset()).toBe(180); // definido em vite.config.ts
        expect(formatDate('2030-12-31')).toBe('31/12/2030');
        expect(toDateOnly(parseDateOnly('2030-12-31'))).toBe('2030-12-31');
    });

    it('mostra um traço quando a data é inválida', () => {
        expect(formatDate('sem data')).toBe('-');
    });
});
