import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    NotFoundException,
} from '@nestjs/common';
import { ForbiddenActionError } from '../../../application/auth/errors/forbidden-action.error';
import { InvalidUserDataError } from '../../../application/auth/errors/invalid-user-data.error';
import { StoreNotFoundError } from '../../../application/auth/errors/store-not-found.error';
import { UserAlreadyExistsError } from '../../../application/auth/errors/user-already-exists.error';
import { UserNotFoundError } from '../../../application/auth/errors/user-not-found.error';
import { InvalidUserScopeError } from '../../../core/auth/errors/invalid-user-scope.error';

/**
 * Traduz os erros dos casos de uso para HTTP.
 *
 * Os casos de uso não conhecem HTTP. Erros que não estão aqui sobem como estão
 * e o GlobalExceptionFilter responde 500 sem expor detalhes.
 */
export async function toHttpError<T>(result: Promise<T>): Promise<T> {
    try {
        return await result;
    } catch (error) {
        if (error instanceof ForbiddenActionError) throw new ForbiddenException(error.message);
        if (error instanceof UserNotFoundError) throw new NotFoundException('Usuário não encontrado');
        if (error instanceof StoreNotFoundError) throw new NotFoundException(error.message);
        if (error instanceof UserAlreadyExistsError) throw new ConflictException(error.message);
        if (error instanceof InvalidUserDataError) throw new BadRequestException(error.message);
        if (error instanceof InvalidUserScopeError) throw new BadRequestException('Perfil e loja não combinam');
        throw error;
    }
}
