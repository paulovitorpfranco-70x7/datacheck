/**
 * Forbidden Action Error
 * 
 * Exceção semântica da Application Layer.
 * Lançada quando o usuário não tem permissão para uma ação.
 */

export class ForbiddenActionError extends Error {
    constructor(message: string = 'Ação não permitida') {
        super(message);
        this.name = 'ForbiddenActionError';
    }
}
