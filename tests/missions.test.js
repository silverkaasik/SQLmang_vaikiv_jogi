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
assert.equal(missions.getState().phase, 'completed');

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

db.close();

console.log('Kõik uurimisülesande testid läbitud!');