import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';

import schema from '../data/schema.sql?raw';
import seed from '../data/seed.sql?raw';
import chapter3 from '../data/chapter-3.sql?raw';

import { createDatabaseStore } from './database-core.js';

export async function createDatabase() {
    const SQL = await initSqlJs({
        locateFile: () => wasmUrl
    });

    return createDatabaseStore(SQL, {
        schema,
        seed,
        chapter3
    });
}