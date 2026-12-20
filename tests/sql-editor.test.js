import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { EditorState } from '@codemirror/state';
import { CompletionContext } from '@codemirror/autocomplete';
import { SQLite, sql, schemaCompletionSource, keywordCompletionSource } from '@codemirror/lang-sql';
import { buildCompletionSchema, unqualifiedColumnSource } from '../src/sql-editor.js';
import { createDatabaseStore } from '../src/database-core.js';

const SQL = await initSqlJs();
const read = file => readFileSync(new URL('../data/' + file, import.meta.url), 'utf8');
const database = createDatabaseStore(SQL, {
    schema: read('schema.sql'), seed: read('seed.sql'),
    chapter3: read('chapter-3.sql'), chapter4: read('chapter-4.sql'),
    inspectionEvidence: read('inspection-evidence.sql'),
    responsePlan: read('chapter-5.sql'), followup: read('followup.sql')
});

function getOptions(doc, source) {
    const state = EditorState.create({ doc, extensions: [sql({ dialect: SQLite })] });
    return source(new CompletionContext(state, doc.length, true))?.options ?? [];
}

const schema = () => database.getSchema();
const tableSource = () => schemaCompletionSource({
    dialect: SQLite,
    schema: buildCompletionSchema(schema())
});
const keywordSource = keywordCompletionSource(SQLite, true);
assert.ok(getOptions('SEL', keywordSource).some(option => option.label === 'SELECT'));
assert.ok(getOptions('SELECT * FROM sta', tableSource()).some(option => option.label === 'stations'));
assert.ok(!getOptions('SELECT * FROM comp', tableSource()).some(option => option.label === 'companies'));
assert.ok(getOptions('SELECT reports.', tableSource()).some(option =>
    option.label === 'station_id' && option.detail === 'TEXT'
));
assert.ok(getOptions('SELECT station', unqualifiedColumnSource(schema())).some(option =>
    option.label === 'station_id'
));
assert.equal(getOptions('SELECT * FROM sta', unqualifiedColumnSource(schema())).length, 0);

database.unlockChapter3();
assert.ok(getOptions('SELECT * FROM comp', tableSource()).some(option => option.label === 'companies'));
assert.ok(getOptions('SELECT companies.', tableSource()).some(option => option.label === 'sewer_branch'));
assert.ok(!getOptions('SELECT * FROM insp', tableSource()).some(option => option.label === 'inspection_logs'));

database.reset();
assert.ok(!getOptions('SELECT * FROM comp', tableSource()).some(option => option.label === 'companies'));
assert.equal(getOptions('SELECT companies.', tableSource()).length, 0);

database.close();
console.log('OK: SQL-i märksõna-, tabeli- ja veerusoovitused lähtuvad avatud andmebaasi skeemist.');
