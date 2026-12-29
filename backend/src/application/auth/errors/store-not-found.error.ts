/**
 * Store Not Found Error
 *
 * Exceção semântica da Application Layer.
 * Lançada quando a loja não existe ou é de outra empresa.
 */

export class StoreNotFoundError extends Error {
    constructor() {
        super('Loja não encontrada');
        this.name = 'StoreNotFoundError';
    }
}
