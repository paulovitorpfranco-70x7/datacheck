/**
 * Invalid User Data Error
 *
 * Exceção semântica da Application Layer.
 * Lançada quando os dados informados não permitem salvar o usuário.
 */

export class InvalidUserDataError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'InvalidUserDataError';
    }
}
