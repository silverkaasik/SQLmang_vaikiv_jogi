import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';

import schema from '../data/schema.sql?raw';
import seed from '../data/seed.sql?raw';
import chapter3 from '../data/chapter-3.sql?raw';
import chapter4 from '../data/chapter-4.sql?raw';
import inspectionEvidence from '../data/inspection-evidence.sql?raw';
import responsePlan from '../data/chapter-5.sql?raw';
import followup from '../data/followup.sql?raw';

import { createDatabaseStore } from './database-core.js';

export async function createDatabase() {
    const SQL = await initSqlJs({
        locateFile: () => wasmUrl
    });

    return createDatabaseStore(SQL, {
        schema,
        seed,
        chapter3,
        chapter4,
        inspectionEvidence,
        responsePlan,
        followup
    });
}