import { describe, expect, it } from 'vitest';
import { formatCurrency } from './currency';

describe('formatCurrency', () => {
    it('mostra sempre duas casas e o milhar', () => {
        expect(formatCurrency(25.2)).toBe('R$ 25,20');
        expect(formatCurrency(1234.5)).toBe('R$ 1.234,50');
        expect(formatCurrency(0)).toBe('R$ 0,00');
    });
});
