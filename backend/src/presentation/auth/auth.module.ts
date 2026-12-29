/**
 * Auth Module
 * 
 * Módulo de autenticação que integra todas as camadas.
 * Configura injeção de dependências seguindo Clean Architecture.
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule, JwtService, JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

// Domain (não precisa registrar, são POJO puros)

// Infrastructure - Entities
import { UserOrmEntity } from '../../infrastructure/auth/persistence/user.orm-entity';
import { RefreshTokenOrmEntity } from '../../infrastructure/auth/persistence/refresh-token.orm-entity';
import { StoreOrmEntity } from '../../infrastructure/auth/persistence/store.orm-entity';

// Infrastructure - Implementations
import { UserRepositoryImpl } from '../../infrastructure/auth/persistence/user.repository.impl';
import { RefreshTokenRepositoryImpl } from '../../infrastructure/auth/persistence/refresh-token.repository.impl';
import { StoreRepositoryImpl } from '../../infrastructure/auth/persistence/store.repository.impl';
import { BcryptPasswordHasher } from '../../infrastructure/auth/security/bcrypt-password-hasher';
import { JwtTokenServiceImpl } from '../../infrastructure/auth/security/jwt-token-service';
import { JwtStrategy } from '../../infrastructure/auth/security/jwt.strategy';
import { JwtAuthGuard } from '../../infrastructure/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../infrastructure/auth/guards/roles.guard';

// Application - Use Cases
import { LoginUseCase } from '../../application/auth/use-cases/login.use-case';
import { RefreshTokenUseCase } from '../../application/auth/use-cases/refresh-token.use-case';
import { CreateUserUseCase } from '../../application/auth/use-cases/create-user.use-case';
import { ListUsersUseCase } from '../../application/auth/use-cases/list-users.use-case';
import { UpdateUserUseCase } from '../../application/auth/use-cases/update-user.use-case';
import { DeleteUserUseCase } from '../../application/auth/use-cases/delete-user.use-case';
import { CreateStoreUseCase } from '../../application/auth/use-cases/create-store.use-case';
import { ListStoresUseCase } from '../../application/auth/use-cases/list-stores.use-case';
import { UpdateStoreUseCase } from '../../application/auth/use-cases/update-store.use-case';

// Application - Ports (Symbols e contratos)
import { IUserRepository, USER_REPOSITORY } from '../../application/auth/ports/user.repository';
import { IRefreshTokenRepository, REFRESH_TOKEN_REPOSITORY } from '../../application/auth/ports/refresh-token.repository';
import { IPasswordHasher, PASSWORD_HASHER } from '../../application/auth/ports/password-hasher';
import { ITokenService, TOKEN_SERVICE } from '../../application/auth/ports/token-service';
import { IStoreRepository, STORE_REPOSITORY } from '../../application/auth/ports/store.repository';

// Presentation - Controllers
import { AuthController } from './controllers/auth.controller';
import { UsersController } from './controllers/users.controller';
import { StoresController } from './controllers/stores.controller';

// Presentation - Interceptors
import { TenantContextInterceptor } from './interceptors/tenant-context.interceptor';

@Module({
    imports: [
        TypeOrmModule.forFeature([UserOrmEntity, RefreshTokenOrmEntity, StoreOrmEntity]),
        PassportModule.register({ defaultStrategy: 'jwt' }),
        JwtModule.registerAsync({
            useFactory: () => {
                const secret = process.env.JWT_SECRET;
                // JWT_SECRET é SEMPRE obrigatório
                // Em testes, definido via test/setup.ts
                if (!secret) {
                    throw new Error(
                        'JWT_SECRET environment variable must be defined. ' +
                        'Set it in .env for development or via environment variables in production.'
                    );
                }
                return {
                    secret: secret,
                    signOptions: { expiresIn: (process.env.JWT_EXPIRES_IN || '8h') as JwtSignOptions['expiresIn'] },
                };
            },
        }),
    ],
    controllers: [AuthController, UsersController, StoresController],
    providers: [
        // Infrastructure Implementations
        {
            provide: USER_REPOSITORY,
            useClass: UserRepositoryImpl,
        },
        {
            provide: REFRESH_TOKEN_REPOSITORY,
            useClass: RefreshTokenRepositoryImpl,
        },
        {
            provide: PASSWORD_HASHER,
            useClass: BcryptPasswordHasher,
        },
        {
            provide: TOKEN_SERVICE,
            useFactory: (jwtService: JwtService) => new JwtTokenServiceImpl(jwtService),
            inject: [JwtService],
        },
        JwtStrategy,
        JwtAuthGuard,
        RolesGuard,
        TenantContextInterceptor,

        // Use Cases (Factory with dependency injection)
        {
            provide: LoginUseCase,
            useFactory: (userRepo: IUserRepository, passwordHasher: IPasswordHasher, tokenService: ITokenService, refreshTokenRepo: IRefreshTokenRepository) => {
                return new LoginUseCase(userRepo, passwordHasher, tokenService, refreshTokenRepo);
            },
            inject: [USER_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE, REFRESH_TOKEN_REPOSITORY],
        },
        {
            provide: RefreshTokenUseCase,
            useFactory: (refreshTokenRepo: IRefreshTokenRepository, userRepo: IUserRepository, tokenService: ITokenService) => {
                return new RefreshTokenUseCase(refreshTokenRepo, userRepo, tokenService);
            },
            inject: [REFRESH_TOKEN_REPOSITORY, USER_REPOSITORY, TOKEN_SERVICE],
        },
        {
            provide: CreateUserUseCase,
            useFactory: (userRepo: IUserRepository, passwordHasher: IPasswordHasher) => {
                return new CreateUserUseCase(userRepo, passwordHasher);
            },
            inject: [USER_REPOSITORY, PASSWORD_HASHER],
        },
        {
            provide: ListUsersUseCase,
            useFactory: (userRepo: IUserRepository) => {
                return new ListUsersUseCase(userRepo);
            },
            inject: [USER_REPOSITORY],
        },
        {
            provide: UpdateUserUseCase,
            useFactory: (userRepo: IUserRepository, passwordHasher: IPasswordHasher) => {
                return new UpdateUserUseCase(userRepo, passwordHasher);
            },
            inject: [USER_REPOSITORY, PASSWORD_HASHER],
        },
        {
            provide: DeleteUserUseCase,
            useFactory: (userRepo: IUserRepository) => {
                return new DeleteUserUseCase(userRepo);
            },
            inject: [USER_REPOSITORY],
        },
        {
            provide: STORE_REPOSITORY,
            useClass: StoreRepositoryImpl,
        },
        {
            provide: CreateStoreUseCase,
            useFactory: (storeRepo: IStoreRepository) => {
                return new CreateStoreUseCase(storeRepo);
            },
            inject: [STORE_REPOSITORY],
        },
        {
            provide: ListStoresUseCase,
            useFactory: (storeRepo: IStoreRepository) => {
                return new ListStoresUseCase(storeRepo);
            },
            inject: [STORE_REPOSITORY],
        },
        {
            provide: UpdateStoreUseCase,
            useFactory: (storeRepo: IStoreRepository) => {
                return new UpdateStoreUseCase(storeRepo);
            },
            inject: [STORE_REPOSITORY],
        },
    ],
    exports: [
        USER_REPOSITORY,
        PASSWORD_HASHER,
        TOKEN_SERVICE,
        JwtAuthGuard,
        RolesGuard,
    ],
})
export class AuthModule { }
