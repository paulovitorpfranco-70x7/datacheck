import { Client } from 'pg';

async function run() {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
        console.error('DB_FAIL: DATABASE_URL is not defined');
        process.exit(1);
    }

    const client = new Client({
        connectionString: databaseUrl,
        ssl: {
            rejectUnauthorized: false,
        },
    });

    try {
        await client.connect();

        const result = await client.query('SELECT 1 as ok;');

        if (result.rows?.[0]?.ok === 1) {
            console.log('DB_OK');
            process.exit(0);
        } else {
            console.error('DB_FAIL: Unexpected query result', result.rows);
            process.exit(1);
        }
    } catch (err: any) {
        console.error('DB_FAIL');
        console.error('message:', err.message);
        console.error('code:', err.code);
        process.exit(1);
    } finally {
        try {
            await client.end();
        } catch (_) { }
    }
}

run();
