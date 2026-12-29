/**
 * JWT Strategy
 * 
 * Infrastructure Layer - Estratégia Passport para validar JWT.
 * Extrai payload e anexa ao request.user.
 * NÃO valida regras de negócio nem acessa banco.
 */

import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { TokenPayload } from '../../../application/auth/ports/token-service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor() {
        const secret = process.env.JWT_SECRET;
        // Security Sprint PR-4: JWT_SECRET obrigatório (exceto em testes)
        if (!secret && process.env.NODE_ENV !== 'test') {
            throw new Error('JWT_SECRET environment variable must be defined');
        }
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: secret || 'test-secret-key',
        });
    }

    async validate(payload: TokenPayload) {
        // Extrair todos os campos do payload e anexar ao request.user
        return {
            userId: payload.sub,
            role: payload.role,
            tenantId: payload.tenantId,
            storeId: payload.storeId,
        };
    }
}
