import { describe, expect, it } from 'vitest';
import { rowsToObjects } from './rowsToObjects';

describe('rowsToObjects', () => {
    it('usa a primeira linha como nome das colunas', () => {
        expect(rowsToObjects([
            ['EAN ', 'Descrição', null],
            [2000000000015, 'Dipirona 500mg', 'sem título'],
        ])).toEqual([{ EAN: 2000000000015, 'Descrição': 'Dipirona 500mg' }]);
    });

    it('ignora células e linhas vazias', () => {
        expect(rowsToObjects([['EAN', 'Custo'], [null, null], ['123', '']])).toEqual([{ EAN: '123' }]);
    });

    it('aceita planilha vazia', () => {
        expect(rowsToObjects([])).toEqual([]);
    });
});
