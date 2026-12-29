import { addDays, daysBetween, today } from '@/shared/date/date-only';

describe('datas sem hora', () => {
    it('usa o dia do Brasil, mesmo quando em UTC já é o seguinte', () => {
        expect(today(new Date('2026-03-11T01:30:00Z'))).toBe('2026-03-10');
        expect(today(new Date('2026-03-11T03:00:00Z'))).toBe('2026-03-11');
    });

    it('soma dias e conta intervalos entre meses', () => {
        expect(addDays('2026-01-31', 30)).toBe('2026-03-02');
        expect(daysBetween('2026-01-31', '2026-03-02')).toBe(30);
        expect(daysBetween('2026-03-10', '2026-03-09')).toBe(-1);
    });
});
