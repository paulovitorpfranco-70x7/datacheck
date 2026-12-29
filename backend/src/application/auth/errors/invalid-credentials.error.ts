/**
 * Invalid Credentials Error
 * 
 * Exceção semântica da Application Layer.
 * Lançada quando CPF ou senha estão incorretos.
 * Sem semântica HTTP - tradução fica na Presentation Layer.
 */

export class InvalidCredentialsError extends Error {
    constructor() {
        super('Credenciais inválidas');
        this.name = 'InvalidCredentialsError';
    }
}
