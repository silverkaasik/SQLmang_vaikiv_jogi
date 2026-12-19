import initSqlJs from 'sql.js';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const SQL = await initSqlJs();
const db = new SQL.Database();

const schema = readFileSync('data/schema.sql', 'utf8');
const seed = readFileSync('data/seed.sql', 'utf8');

db.exec(schema);
db.exec(seed);

// Abifunktsioon SQL-päringu tulemuste lugemiseks
function query(sql) {
    return db.exec(sql)[0]?.values ?? [];
}

// Kontrollime tabelite ridade arvu
assert.deepEqual(query('SELECT COUNT(*) FROM stations'), [[6]]);
assert.deepEqual(query('SELECT COUNT(*) FROM reports'), [[6]]);
assert.deepEqual(query('SELECT COUNT(*) FROM substances'), [[3]]);
assert.deepEqual(query('SELECT COUNT(*) FROM river_samples'), [[25]]);

console.log('OK: Kõik algandmed on lisatud.');

// Kontrollime tabelite seoseid
assert.deepEqual(query('PRAGMA foreign_keys'), [[1]]);
assert.deepEqual(query('PRAGMA foreign_key_check'), []);

console.log('OK: Tabelite seosed on korrektsed.');

// Kontrollime esimese uurimisülesande tulemust
const affectedStations = query(`
    SELECT DISTINCT station_id
    FROM reports
    WHERE report_date = '2027-06-18'
    AND (animal_group = 'fish' OR animal_group = 'waterbird')
    ORDER BY station_id
`);

assert.deepEqual(affectedStations, [['S04'], ['S05']]);

console.log('OK: Kahjustatud piirkonnad on tuvastatavad.');

// Kontrollime reostusnäitajate kokkuvõtet
const pollution = query(`
    SELECT substance_code, COUNT(*) AS abnormal_count
    FROM river_samples
    WHERE sample_date = '2027-06-18'
    AND warning_ratio > 1
    GROUP BY substance_code
    ORDER BY abnormal_count DESC
`);

assert.deepEqual(pollution, [['CU', 3], ['NUT', 1]]);

console.log('OK: Reostusnäitajate analüüs töötab.');

// Kontrollime tabelite ühendamist
const stations = query(`
    SELECT s.id, r.warning_ratio
    FROM river_samples AS r
    INNER JOIN stations AS s ON r.station_id = s.id
    WHERE r.sample_date = '2027-06-18'
    AND r.substance_code = 'CU'
    ORDER BY r.warning_ratio DESC
    LIMIT 3
`);

assert.deepEqual(stations, [
    ['S03', 6.8],
    ['S04', 4.9],
    ['S05', 2.4]
]);

console.log('OK: Tabelite ühendamine ja järjestamine töötavad.');

console.log('SQLite versioon:', query('SELECT sqlite_version()')[0][0]);

db.close();

console.log('Kõik andmebaasi testid läbitud!');