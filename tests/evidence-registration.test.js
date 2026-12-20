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
  inspectionEvidence: readSql('inspection-evidence.sql'),
  responsePlan: readSql('chapter-5.sql'),
  followup: readSql('followup.sql')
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

// Reageerimisplaan avaneb ka nelja tõendiga.
database.unlockResponsePlan();
const planRows = () => database.executeQuery(
  'SELECT action_id, company_id, status FROM response_plan ORDER BY action_id;'
)[0]?.values ?? [];
assert.deepEqual(planRows(), [['A90', null, 'draft']]);

// Vigane ettevõte, kaitstud andmete muutmine ja skeemimuutus ei tohi midagi salvestada.
for (const sql of [
  "INSERT INTO response_plan VALUES ('A02', 'C99', 'draft');",
  "INSERT INTO response_plan VALUES ('A02', 'C01', 'approved');",
  "INSERT INTO response_plan VALUES ('A02', 'C01', 'draft'); UPDATE companies SET name = 'Muudetud';",
  "INSERT INTO response_plan VALUES ('A02', 'C01', 'draft'); CREATE TABLE extra (id);",
  "DELETE FROM response_plan WHERE action_id = 'A90';",
  "INSERT INTO response_plan VALUES ('A02', 'C01', 'draft'); INVALID SQL;"
]) {
  assert.throws(() => database.executePlanChange(sql, 'insert'));
  assert.deepEqual(planRows(), [['A90', null, 'draft']]);
}

database.executePlanChange(`
  INSERT INTO response_plan (action_id, company_id)
  SELECT 'A02', id FROM companies WHERE id = 'C01'
  UNION ALL SELECT 'A03', NULL;
`, 'insert');
assert.deepEqual(planRows(), [
  ['A02', 'C01', 'draft'], ['A03', null, 'draft'], ['A90', null, 'draft']
]);
assert.throws(() => database.executePlanChange(
  "DELETE FROM response_plan WHERE action_id = 'A02';", 'delete'
));
assert.throws(() => database.executePlanChange(
  "DELETE FROM response_plan WHERE action_id = 'A90'; DELETE FROM case_evidence;", 'delete'
));
assert.equal(planRows().length, 3);

database.executePlanChange(
  "DELETE FROM response_plan WHERE action_id = 'A90' AND status = 'draft';", 'delete'
);
assert.equal(planRows().length, 2);
assert.equal(registeredEvidence().length, 4);

// Kinnitamata plaani ei saa ellu viia; vigased UPDATE-käsud
// ei tohi muuta plaani ega tõendeid.
assert.throws(() => database.getApprovedResponsePlan());
for (const sql of [
  "UPDATE response_plan SET status = 'completed';",
  "UPDATE response_plan SET company_id = 'C02', status = 'approved';",
  "UPDATE response_plan SET status = 'approved'; DELETE FROM case_evidence;",
  "DELETE FROM response_plan;"
]) {
  assert.throws(() => database.executePlanChange(sql, 'approve'));
  assert.deepEqual(planRows(), [['A02', 'C01', 'draft'], ['A03', null, 'draft']]);
}

database.executePlanChange(
  "UPDATE response_plan SET status = 'approved' WHERE action_id IN ('A02', 'A03');", 'approve'
);
assert.equal(database.getApprovedResponsePlan().length, 2);
assert.throws(() => database.executeQuery('SELECT * FROM followup_samples;'));
database.completeResponsePlan();
assert.deepEqual(planRows(), [['A02', 'C01', 'completed'], ['A03', null, 'completed']]);
assert.throws(() => database.completeResponsePlan());
assert.equal(registeredEvidence().length, 4);

// Uue mängu alustamisel taastatakse algseis.
database.reset();

assert.throws(() => {
  database.executeQuery('SELECT * FROM case_evidence;');
});

assert.throws(() => database.executeQuery('SELECT * FROM response_plan;'));
assert.throws(() => database.executeQuery('SELECT * FROM followup_samples;'));
assert.throws(() => database.executePlanChange(
  "INSERT INTO response_plan VALUES ('A02', 'C01', 'draft');", 'insert'
));

database.close();

console.log('OK: Tõendite registreerimine ja andmete kaitse töötavad.');