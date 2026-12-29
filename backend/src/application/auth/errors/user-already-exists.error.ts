/**
 * User Already Exists Error
 * 
 * Exceção semântica da Application Layer.
 * Lançada quando tenta cadastrar usuário com CPF já existente.
 */

export class UserAlreadyExistsError extends Error {
    constructor(cpf: string) {
        super(`Já existe um usuário com o CPF: ${cpf}`);
        this.name = 'UserAlreadyExistsError';
    }
}
