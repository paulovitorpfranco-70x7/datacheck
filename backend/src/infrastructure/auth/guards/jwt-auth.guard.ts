/**
 * JWT Auth Guard
 * 
 * Infrastructure Layer - Guard para proteger rotas com JWT.
 */

import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') { }
