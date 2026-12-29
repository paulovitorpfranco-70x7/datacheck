import * as path from 'path';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { buildDatabaseConfig } from './database.config';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export default new DataSource({
    ...buildDatabaseConfig(),
    migrations: [path.resolve(__dirname, '../migrations/*.{ts,js}')],
});
