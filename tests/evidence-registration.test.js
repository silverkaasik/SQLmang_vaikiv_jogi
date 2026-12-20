import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { createDatabaseStore } from '../src/database-core.js';

const SQL = await initSqlJs();

function readSql(filename) {
  return readFileSync(
    new URL(`../data/${filename}`, import.meta.url),
    'utf8'
  );
}

const database = createDatabaseStore(SQL, {
  schema: readSql('schema.sql'),
  seed: readSql('seed.sql'),
  chapter3: readSql('chapter-3.sql'),
  chapter4: readSql('chapter-4.sql'),
  inspectionEvidence: readSql('inspection-evidence.sql')
});

function registeredEvidence() {
  return database.executeQuery(`
    SELECT evidence_id
    FROM case_evidence
    ORDER BY evidence_id;
  `)[0]?.values ?? [];
}

// Tõendite registreerimine on alguses suletud.
assert.throws(() => {
  database.executeEvidenceInsert(`
    INSERT INTO case_evidence VALUES ('E01');
  `);
});

// Avame uurimisetapid.
database.unlockChapter3(() => {});
database.collectSewerSample('N02', () => {});
database.unlockChapter4('C01', () => {});
database.registerInspectionEvidence();

assert.deepEqual(registeredEvidence(), []);

// Avastamata tõendi lisamine peab ebaõnnestuma.
assert.throws(() => {
  database.executeEvidenceInsert(`
    INSERT INTO case_evidence VALUES ('E02A');
  `);
});

// Olematu tõendi lisamine peab ebaõnnestuma.
assert.throws(() => {
  database.executeEvidenceInsert(`
    INSERT INTO case_evidence VALUES ('E99');
  `);
});

// Kaitstud andmete muutmine peab ebaõnnestuma.
assert.throws(() => {
  database.executeEvidenceInsert(`
    INSERT INTO case_evidence VALUES ('E01');
    DELETE FROM available_evidence;
  `);
});

assert.deepEqual(registeredEvidence(), []);

// Õige tõendi registreerimine.
const result = database.executeEvidenceInsert(`
  INSERT INTO case_evidence VALUES ('E01');
`);

assert.equal(result.added, 1);
assert.deepEqual(registeredEvidence(), [['E01']]);

// Korduva tõendi lisamine peab ebaõnnestuma.
assert.throws(() => {
  database.executeEvidenceInsert(`
    INSERT INTO case_evidence VALUES ('E01');
  `);
});

// Registreeritud tõendi kustutamine peab ebaõnnestuma.
assert.throws(() => {
  database.executeEvidenceInsert(`
    DELETE FROM case_evidence;
  `);
});

// Ülejäänud avastatud tõendite registreerimine.
database.executeEvidenceInsert(`
  INSERT INTO case_evidence (evidence_id)
  VALUES ('E02B'), ('E03'), ('E04');
`);

assert.deepEqual(registeredEvidence(), [
  ['E01'],
  ['E02B'],
  ['E03'],
  ['E04']
]);

// Uue mängu alustamisel taastatakse algseis.
database.reset();

assert.throws(() => {
  database.executeQuery('SELECT * FROM case_evidence;');
});

database.close();

console.log('OK: Tõendite registreerimine ja andmete kaitse töötavad.');