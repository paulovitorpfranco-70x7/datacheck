import { describe, expect, it } from 'vitest';
import { calculateStatus } from './batchStatus';

describe('calculateStatus', () => {
    it.each([
        [-1, 'expired'],
        [0, 'danger'],
        [30, 'danger'],
        [31, 'warning'],
        [90, 'warning'],
        [91, 'safe'],
    ])('com %i dias restantes, o lote fica "%s"', (days, status) => {
        expect(calculateStatus(days)).toBe(status);
    });
});
