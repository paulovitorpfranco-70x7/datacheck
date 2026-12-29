import { Batch } from '@/modules/products/entities/batch.entity';
import { Product } from '@/modules/products/entities/product.entity';

const NOW = new Date('2026-03-10T12:00:00Z');

function batch(expirationDate: string, quantity = 1, product: Partial<Product> = {}): Batch {
    return Object.assign(new Batch(), {
        expirationDate,
        quantity,
        product: { description: 'Produto', unitsPerPackage: null, ...product },
    });
}

describe('Batch', () => {
    beforeAll(() => {
        jest.useFakeTimers().setSystemTime(NOW);
    });

    afterAll(() => {
        jest.useRealTimers();
    });

    it.each([
        ['2026-03-09', 'expired'],
        ['2026-03-10', 'danger'],
        ['2026-04-09', 'danger'],
        ['2026-04-10', 'warning'],
        ['2026-06-08', 'warning'],
        ['2026-06-09', 'safe'],
    ])('com validade em %s o lote fica "%s"', (date, status) => {
        expect(batch(date).getStatus()).toBe(status);
    });

    it('está em risco quando há mais unidades do que dias até vencer', () => {
        expect(batch('2026-03-30', 45).isAtRisk()).toBe(true);
        expect(batch('2026-03-30', 5).isAtRisk()).toBe(false);
    });

    it('conta as unidades dentro da embalagem', () => {
        expect(batch('2026-03-30', 5, { unitsPerPackage: 10 }).isAtRisk()).toBe(true);
    });

    it('trata embalagem com mais de 30 unidades como risco nos últimos 30 dias', () => {
        const product = { description: 'Metformina 850mg 60 comprimidos' };
        expect(batch('2026-03-30', 1, product).isAtRisk()).toBe(true);
        expect(batch('2026-06-30', 1, product).isAtRisk()).toBe(false);
    });
});
