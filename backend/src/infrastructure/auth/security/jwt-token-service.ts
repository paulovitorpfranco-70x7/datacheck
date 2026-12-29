/**
 * JWT Token Service
 * 
 * Infrastructure Layer - Implementação do ITokenService usando JWT.
 */

import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ITokenService, TokenPayload } from '../../../application/auth/ports/token-service';

@Injectable()
export class JwtTokenServiceImpl implements ITokenService {
    constructor(private readonly jwtService: JwtService) { }

    sign(payload: TokenPayload): string {
        return this.jwtService.sign(payload);
    }

    verify(token: string): TokenPayload | null {
        try {
            return this.jwtService.verify<TokenPayload>(token);
        } catch {
            return null;
        }
    }
}
