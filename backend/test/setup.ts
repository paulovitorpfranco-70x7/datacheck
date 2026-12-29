/**
 * Variáveis de ambiente dos testes.
 *
 * O banco vem só de TEST_DB_*, nunca do .env, e o nome precisa terminar em
 * "_test": os testes apagam as tabelas antes de cada arquivo.
 */
process.env.NODE_ENV = 'test';
process.env.TZ = 'America/Sao_Paulo'; // onde o sistema é usado; a CI roda em UTC
process.env.JWT_SECRET = 'apenas-para-testes';
process.env.JWT_EXPIRES_IN = '1h';

process.env.DATABASE_URL = '';
process.env.DB_HOST = process.env.TEST_DB_HOST || 'localhost';
process.env.DB_PORT = process.env.TEST_DB_PORT || '5432';
process.env.DB_USERNAME = process.env.TEST_DB_USERNAME || 'postgres';
process.env.DB_PASSWORD = process.env.TEST_DB_PASSWORD || 'postgres123';
process.env.DB_DATABASE = process.env.TEST_DB_DATABASE || 'datacheck_test';

if (!process.env.DB_DATABASE.endsWith('_test')) {
    throw new Error(`Banco de teste inválido: "${process.env.DB_DATABASE}". O nome precisa terminar em "_test".`);
}
