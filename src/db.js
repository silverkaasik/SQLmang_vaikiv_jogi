import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import schema from '../data/schema.sql?raw';
import seed from '../data/seed.sql?raw';

export async function createDatabase() {
    const SQL = await initSqlJs({
        locateFile: () => wasmUrl
    });

    const db = new SQL.Database();

    db.exec(schema);
    db.exec(seed);

    const tables = db.exec(`
        SELECT name
        FROM sqlite_master
        WHERE type = 'table'
        AND name NOT LIKE 'sqlite_%'
        ORDER BY name
    `)[0].values.flat();

    const initialData = db.export();
    db.close();

    return {
        tables,

        executeQuery(sql) {
            const queryDb = new SQL.Database(initialData.slice());

            try {
                queryDb.run('PRAGMA foreign_keys = ON');
                queryDb.run('PRAGMA query_only = ON');

                return queryDb.exec(sql);
            } finally {
                queryDb.close();
            }
        }
    };
}