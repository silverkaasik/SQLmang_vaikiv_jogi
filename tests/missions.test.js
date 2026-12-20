import initSqlJs from 'sql.js';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/game-engine.js';
import { MissionEngine } from '../src/missions.js';
import { createDatabaseStore } from '../src/database-core.js';

const SQL = await initSqlJs();
const db = new SQL.Database();

db.exec(readFileSync('data/schema.sql', 'utf8'));
db.exec(readFileSync('data/seed.sql', 'utf8'));

const game = new GameEngine();
const database = createDatabaseStore(SQL, {
    schema: readFileSync('data/schema.sql', 'utf8'),
    seed: readFileSync('data/seed.sql', 'utf8'),
    chapter3: readFileSync('data/chapter-3.sql', 'utf8'),
chapter4: readFileSync('data/chapter-4.sql', 'utf8'),
inspectionEvidence: readFileSync('data/inspection-evidence.sql', 'utf8'),
    responsePlan: readFileSync('data/chapter-5.sql', 'utf8')
});

const missions = new MissionEngine(game, database);
assert.equal(missions.getState().phase, 'intro');

missions.startInvestigation();

assert.equal(missions.getState().phase, 'investigation');

const initialState = game.getState();

// Vale päring
const incorrect = db.exec(`
    SELECT station_id FROM reports;
`);

assert.equal(missions.submitResult(incorrect), false);
assert.deepEqual(game.getState(), initialState);

console.log('OK: Vale tulemus ei vii edasi ega kuluta ressursse.');

// Õige päring
const correct = db.exec(`
    SELECT DISTINCT station_id
    FROM reports
    WHERE report_date = '2027-06-18'
    AND (animal_group = 'fish' OR animal_group = 'waterbird');
`);

assert.equal(missions.submitResult(correct), true);
assert.equal(missions.getState().phase, 'decision');

console.log('OK: Õige tulemus avab otsustamisetapi.');

// Kaitsetegevus
missions.chooseProtection(true);

assert.equal(game.getState().budget, 10500);
assert.equal(game.getState().time, '09.00');
assert.equal(game.getState().risk, 10);
assert.equal(missions.getState().phase, 'lab-analysis');

console.log('OK: Kaitsetegevus mõjutab mänguseisu.');

// Taastame algseisu
missions.reset();

assert.deepEqual(game.getState(), initialState);
assert.equal(missions.getState().phase, 'intro');

missions.startInvestigation();

// Teistsugune korrektne SQL-päring
const alternative = db.exec(`
    SELECT DISTINCT station_id AS koht
    FROM reports
    WHERE report_date = '2027-06-18'
    AND animal_group IN ('fish', 'waterbird')
    ORDER BY station_id DESC;
`);

assert.equal(missions.submitResult(alternative), true);

console.log('OK: Samaväärne SQL-lahendus aktsepteeritakse.');

missions.chooseProtection(false);

assert.deepEqual(game.getState(), initialState);

console.log('OK: Kaitsetegevusest loobumine ei kuluta ressursse.');

// Peatükk 2: reostusnäitajate analüüs
const pollutionResult = db.exec(`
    SELECT substance_code, COUNT(*) AS abnormal_count
    FROM river_samples
    WHERE sample_date = '2027-06-18'
    AND warning_ratio > 1
    GROUP BY substance_code
    ORDER BY abnormal_count DESC;
`);

assert.equal(missions.submitResult(pollutionResult), true);
assert.equal(missions.getState().phase, 'station-analysis');
assert.equal(missions.getState().identifiedSubstance, 'CU');

console.log('OK: Reostusaine analüüs töötab.');

// Kolme suurima kõrvalekaldega seirejaama leidmine
const stationResult = db.exec(`
    SELECT s.id, s.name, r.warning_ratio
    FROM river_samples AS r
    INNER JOIN stations AS s ON r.station_id = s.id
    WHERE r.sample_date = '2027-06-18'
    AND r.substance_code = 'CU'
    ORDER BY r.warning_ratio DESC
    LIMIT 3;
`);

assert.equal(missions.submitResult(stationResult), true);
assert.equal(missions.getState().phase, 'station-control');

console.log('OK: Seirejaamade analüüs töötab.');

// Kontrollime vale seirejaama
assert.equal(missions.controlStation('S02'), false);

assert.equal(game.getState().budget, 11400);
assert.equal(game.getState().time, '09.00');
assert.equal(game.getState().risk, 25);
assert.equal(missions.getState().phase, 'station-control');

console.log('OK: Vale piirkonna kontrollimine kulutab ressursse.');

// Sama jaama ei saa uuesti kontrollida
assert.throws(
    () => missions.controlStation('S02'),
    /juba kontrollitud/
);

// Kontrollime õiget seirejaama
assert.equal(missions.controlStation('S03'), true);

assert.equal(game.getState().budget, 10800);
assert.equal(game.getState().time, '10.00');
assert.equal(game.getState().risk, 30);

assert.equal(missions.getState().phase, 'company-analysis');
assert.equal(missions.getState().dischargeStation, 'S03');
assert.equal(game.getState().sourceStopped, false);

console.log('OK: Reostuse jõkke sattumise koht on tuvastatud.');
// Peatükk 3: kahtlusaluste tuvastamine
assert.equal(database.tables.includes('companies'), true);

const companyResult = database.executeQuery(`
    SELECT DISTINCT c.id, c.name, c.sewer_branch
    FROM companies AS c
    INNER JOIN company_substances AS cs
        ON c.id = cs.company_id
    WHERE c.sector IN ('metal', 'chemical')
    AND cs.substance_code = 'CU'
    AND c.sewer_branch IS NOT NULL
`);

assert.equal(missions.submitResult(companyResult), true);
assert.equal(missions.getState().phase, 'sewer-sampling');

console.log('OK: Kahtlusaluste tuvastamine töötab.');

// Tellime esimese proovi
missions.collectSewerSample('N01');

assert.equal(game.getState().budget, 10100);
assert.equal(game.getState().time, '11.00');
assert.equal(game.getState().risk, 35);

// Sama proovi korduv tellimine on keelatud
assert.throws(
    () => missions.collectSewerSample('N01'),
    /juba tellitud/
);

const sewerQuery = `
    SELECT branch_id, warning_ratio
    FROM sewer_samples
    WHERE substance_code = 'CU'
    AND warning_ratio > 1
    ORDER BY warning_ratio DESC;
`;

assert.equal(
    missions.submitResult(database.executeQuery(sewerQuery)),
    false
);

console.log('OK: Esimene proov ei kinnita reostusallikat.');

// Tellime teise proovi
missions.collectSewerSample('N02');

assert.equal(game.getState().budget, 9400);
assert.equal(game.getState().time, '12.00');
assert.equal(game.getState().risk, 40);

assert.equal(
    missions.submitResult(database.executeQuery(sewerQuery)),
    true
);

assert.equal(missions.getState().phase, 'company-selection');

console.log('OK: Proovitulemuste võrdlemine töötab.');

// Valime kahtlusaluse
assert.equal(missions.chooseCompany('C02'), false);
assert.equal(missions.chooseCompany('C01'), true);

assert.equal(missions.getState().suspectCompany, 'C01');
assert.equal(missions.getState().phase, 'company-inspection');

console.log('OK: Edasiseks uurimiseks on valitud õige ettevõte.');
// Peatükk 4: ettevõtte kontroll
assert.equal(database.tables.includes('inspection_logs'), false);

missions.inspectCompany();

assert.equal(game.getState().budget, 8400);
assert.equal(game.getState().time, '14.00');
assert.equal(game.getState().risk, 50);

assert.equal(missions.getState().phase, 'inspection-analysis');

assert.equal(database.tables.includes('inspection_logs'), true);

console.log('OK: Ettevõtte kontroll töötab.');

// Vale päring sisaldab ka asjasse mittepuutuvat tootmislogi
const wrongLogs = database.executeQuery(`
    SELECT log_code, event_time, description
    FROM inspection_logs
    ORDER BY event_time
`);

assert.equal(missions.submitResult(wrongLogs), false);

assert.equal(
    database.executeQuery('SELECT COUNT(*) FROM available_evidence')[0].values[0][0],
    3
);

// Hoolduslogide korrektne analüüsimine
const correctLogs = database.executeQuery(`
    SELECT log_code, event_time, description
    FROM inspection_logs
    WHERE company_id = 'C01'
    AND log_code LIKE 'H-%'
    ORDER BY event_time, log_code
`);

assert.equal(missions.submitResult(correctLogs), true);
assert.equal(
  missions.getState().phase,
  'evidence-registration'
);

missions.registerEvidence(`
  INSERT INTO case_evidence (evidence_id)
  VALUES ('E01');
`);

assert.equal(
  missions.getState().phase,
  'evidence-registration'
);

missions.registerEvidence(`
  INSERT INTO case_evidence (evidence_id)
  VALUES ('E02A'), ('E02B'), ('E03'), ('E04');
`);

assert.equal(
  missions.getState().phase,
  'plan-insert'
);

const beforePlan = game.getState();
assert.throws(() => missions.changeResponsePlan(
    "INSERT INTO response_plan VALUES ('A02', 'C02', 'draft');"
));
missions.changeResponsePlan("INSERT INTO response_plan (action_id, company_id) VALUES ('A02', 'C01');");
assert.equal(missions.getState().phase, 'plan-insert');
missions.changeResponsePlan("INSERT INTO response_plan (action_id, company_id) VALUES ('A03', NULL);");
assert.equal(missions.getState().phase, 'plan-cost');

const planCost = `
    SELECT SUM(a.cost) AS total_cost
    FROM response_plan AS p
    INNER JOIN action_catalog AS a ON p.action_id = a.id
    WHERE p.status = 'draft';
`;
assert.equal(missions.submitResult([{columns: ['total_cost'], values: [[3600]]}]), false);
assert.equal(missions.submitResult(database.executeQuery(planCost)), true);
assert.equal(missions.getState().phase, 'plan-delete');
assert.throws(() => missions.changeResponsePlan("DELETE FROM response_plan;"));
missions.changeResponsePlan("DELETE FROM response_plan WHERE action_id = 'A90' AND status = 'draft';");
assert.equal(missions.getState().phase, 'plan-final-cost');
assert.equal(missions.submitResult(database.executeQuery(planCost)), true);
assert.equal(missions.getState().phase, 'plan-ready');
assert.deepEqual(game.getState(), beforePlan);
console.log('OK: Reageerimisplaani koostamine, maksumuse analüüs ja eemaldamine töötavad.');

assert.deepEqual(
    database.executeQuery(`
        SELECT id FROM available_evidence ORDER BY id
    `)[0].values,
    [['E01'], ['E02A'], ['E02B'], ['E03'], ['E04']]
);

console.log('OK: Hoolduslogide analüüs ja tõendite kogumine töötavad.');

// Mängu algseisu taastamine
missions.reset();

assert.deepEqual(game.getState(), initialState);
assert.deepEqual(missions.getState().checkedStations, []);

console.log('OK: Teise peatüki algseisu taastamine töötab.');

db.close();
database.close();

console.log('Kõik uurimisülesande testid läbitud!');