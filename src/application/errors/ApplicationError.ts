// Base error type for the Application Layer
// Nunca lança exceções — sempre retorna via Result

export abstract class ApplicationError extends Error {
    public readonly name: string

    protected constructor(message: string) {
        super(message)
        this.name = this.constructor.name
    }
}

// Erros genéricos e reutilizáveis da Application Layer

export class UnexpectedApplicationError extends ApplicationError {
    constructor(message = 'Unexpected application error') {
        super(message)
    }
}

export class ValidationApplicationError extends ApplicationError {
    constructor(message: string) {
        super(message)
    }
}

export class NotFoundApplicationError extends ApplicationError {
    constructor(message: string) {
        super(message)
    }
}
