/**
 * Roles Decorator
 * 
 * Shared Kernel - Decorator para definir roles necessárias em rotas.
 */

import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../core/auth/value-objects/user-role.vo';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
