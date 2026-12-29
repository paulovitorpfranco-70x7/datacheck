import { describe, expect, it } from 'vitest';
import { errorMessage, HttpError } from './HttpError';

describe('errorMessage', () => {
    it('usa o texto da API, ou o primeiro quando vem uma lista', () => {
        expect(errorMessage(new HttpError(409, 'Conflict', { message: 'EAN já cadastrado' }), 'x')).toBe('EAN já cadastrado');
        expect(errorMessage(new HttpError(400, 'Bad Request', { message: ['EAN inválido', 'outro'] }), 'x')).toBe('EAN inválido');
    });

    it('não mostra mensagens técnicas', () => {
        expect(errorMessage(new HttpError(502, 'Bad Gateway'), 'Tente novamente.')).toBe('Tente novamente.');
        expect(errorMessage(new TypeError('Failed to fetch'), 'Tente novamente.')).toBe('Tente novamente.');
    });
});
