import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const schemaUrl = new URL('../../data/schema.sql', import.meta.url);

export async function initializeDatabase(db) {
    const schema = await readFile(fileURLToPath(schemaUrl), 'utf8');
    await db.query(schema);
}
