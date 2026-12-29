
import { describe, it, expect } from 'vitest';
import { RiskCalculator } from './RiskCalculator';

describe('RiskCalculator', () => {
    it('should identify risk when total units > days remaining', () => {
        const today = new Date('2025-01-01');
        const expDate = new Date('2025-01-10'); // 9 dias

        const result = RiskCalculator.analyze({
            description: 'Dipirona 500mg',
            quantity: 10, // 10 unidades > 9 dias
            expirationDate: expDate,
            currentDate: today
        });

        expect(result).not.toBeNull();
        expect(result?.isLargePackage).toBe(false);
    });

    it('should identify risk for large packages with short expiration', () => {
        const today = new Date('2025-01-01');
        const expDate = new Date('2025-01-20'); // 19 dias (< 30)

        const result = RiskCalculator.analyze({
            description: 'Omega 3 60cps', // 60 unidades (> 30)
            quantity: 1,
            expirationDate: expDate,
            currentDate: today
        });

        expect(result).not.toBeNull();
        expect(result?.isLargePackage).toBe(true);
    });

    it('should return null when there is no risk', () => {
        const today = new Date('2025-01-01');
        const expDate = new Date('2025-02-01'); // 31 dias

        const result = RiskCalculator.analyze({
            description: 'Dipirona 10cp',
            quantity: 1, // 10 unidades < 31 dias
            expirationDate: expDate,
            currentDate: today
        });

        expect(result).toBeNull();
    });
});
