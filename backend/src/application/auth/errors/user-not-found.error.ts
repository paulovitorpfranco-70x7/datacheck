/**
 * User Not Found Error
 * 
 * Exceção semântica da Application Layer.
 * Lançada quando o usuário não é encontrado.
 */

export class UserNotFoundError extends Error {
    constructor(identifier: string) {
        super(`Usuário não encontrado: ${identifier}`);
        this.name = 'UserNotFoundError';
    }
}
