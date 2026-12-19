import initSqlJs from 'sql.js';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/game-engine.js';
import { MissionEngine } from '../src/missions.js';

const SQL = await initSqlJs();
const db = new SQL.Database();

db.exec(readFileSync('data/schema.sql', 'utf8'));
db.exec(readFileSync('data/seed.sql', 'utf8'));

const game = new GameEngine();
const missions = new MissionEngine(game);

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

assert.equal(missions.getState().phase, 'completed');
assert.equal(missions.getState().dischargeStation, 'S03');
assert.equal(game.getState().sourceStopped, false);

console.log('OK: Reostuse jõkke sattumise koht on tuvastatud.');

// Mängu algseisu taastamine
missions.reset();

assert.deepEqual(game.getState(), initialState);
assert.deepEqual(missions.getState().checkedStations, []);

console.log('OK: Teise peatüki algseisu taastamine töötab.');

db.close();

console.log('Kõik uurimisülesande testid läbitud!');