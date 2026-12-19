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

// Kolmanda peatüki andmed pole alguses kättesaadavad
assert.deepEqual(query(`
    SELECT name
    FROM sqlite_master
    WHERE name = 'companies'
`), []);

// Laadime kolmanda peatüki andmed
db.exec(readFileSync('data/chapter-3.sql', 'utf8'));

assert.deepEqual(query('SELECT COUNT(*) FROM companies'), [[6]]);
assert.deepEqual(query('SELECT COUNT(*) FROM company_substances'), [[6]]);
assert.deepEqual(query('SELECT COUNT(*) FROM sewer_samples'), [[0]]);

console.log('OK: Kolmanda peatüki andmed on laaditud.');

// Kontrollime kahtlusaluste leidmist
const companies = query(`
    SELECT DISTINCT c.id, c.name, c.sewer_branch
    FROM companies AS c
    INNER JOIN company_substances AS cs
        ON c.id = cs.company_id
    WHERE c.sector IN ('metal', 'chemical')
    AND cs.substance_code = 'CU'
    AND c.sewer_branch IS NOT NULL
    ORDER BY c.id
`);

assert.deepEqual(companies, [
    ['C01', 'NordMetal', 'N02'],
    ['C02', 'Kivijõe Keemiatööstus', 'N01']
]);

assert.deepEqual(query('PRAGMA foreign_key_check'), []);

console.log('OK: Ettevõtete registri tabeliseosed töötavad.');

// Simuleerime ainult N02 proovi tellimist
db.run(`
    INSERT INTO sewer_samples
        (branch_id, substance_code, warning_ratio)
    VALUES ('N02', 'CU', 8.5)
`);

// Avame neljanda peatüki
db.exec(readFileSync('data/chapter-4.sql', 'utf8'));

// Kontrollime hoolduslogide otsimist
const logs = query(`
    SELECT log_code
    FROM inspection_logs
    WHERE company_id = 'C01'
    AND log_code LIKE 'H-%'
    ORDER BY event_time
`);

assert.deepEqual(logs, [
    ['H-101'],
    ['H-102'],
    ['H-103']
]);

console.log('OK: Hoolduslogide LIKE-päring töötab.');

// Kontrollime olemasolevaid tõendeid
assert.deepEqual(
    query('SELECT id FROM available_evidence ORDER BY id'),
    [['E01'], ['E02B']]
);

// Lisame dokumentide analüüsimisel avastatud tõendid
db.exec(readFileSync('data/inspection-evidence.sql', 'utf8'));

assert.deepEqual(
    query('SELECT id FROM available_evidence ORDER BY id'),
    [['E01'], ['E02B'], ['E03'], ['E04']]
);

console.log('OK: Tõendeid lisatakse vastavalt avastatud andmetele.');

db.close();

console.log('Kõik andmebaasi testid läbitud!');