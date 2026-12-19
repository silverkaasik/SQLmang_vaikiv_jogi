import initSqlJs from 'sql.js';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { createDatabaseStore } from '../src/database-core.js';

const SQL = await initSqlJs();

const database = createDatabaseStore(SQL, {
    schema: readFileSync('data/schema.sql', 'utf8'),
    seed: readFileSync('data/seed.sql', 'utf8'),
    chapter3: readFileSync('data/chapter-3.sql', 'utf8')
});

function query(sql) {
    return database.executeQuery(sql)[0]?.values ?? [];
}

// Kolmanda peatüki andmed on alguses lukus
assert.equal(database.tables.includes('companies'), false);

assert.throws(() => query('SELECT * FROM companies'));

console.log('OK: Avamata peatüki andmed on kaitstud.');

// Kaitseme algandmeid
assert.throws(() => query('DELETE FROM stations'));

assert.deepEqual(
    query('SELECT COUNT(*) FROM stations'),
    [[6]]
);

console.log('OK: Mängija ei saa algandmeid kustutada.');

// Avame kolmanda peatüki
database.unlockChapter3();

assert.equal(database.tables.includes('companies'), true);

assert.deepEqual(
    query('SELECT COUNT(*) FROM sewer_samples'),
    [[0]]
);

console.log('OK: Kolmanda peatüki avamine töötab.');

// Kui tegevuse eest tasumine ebaõnnestub,
// ei tohi proovitulemus andmebaasi jääda.
assert.throws(() => {
    database.collectSewerSample('N01', () => {
        throw new Error('Eelarvest ei piisa.');
    });
});

assert.deepEqual(
    query('SELECT COUNT(*) FROM sewer_samples'),
    [[0]]
);

console.log('OK: Ebaõnnestunud tegevus ei lisa proovitulemust.');

let spent = 0;

// Tellime esimese proovi
database.collectSewerSample('N01', () => {
    spent += 700;
});

assert.deepEqual(
    query('SELECT branch_id, warning_ratio FROM sewer_samples'),
    [['N01', 0.6]]
);

// Sama proovi ei tohi uuesti lisada
assert.throws(() => {
    database.collectSewerSample('N01', () => {
        spent += 700;
    });
});

assert.equal(spent, 700);

console.log('OK: Proovide lisamine ja kordamise kaitse töötavad.');

// Tellime teise proovi
database.collectSewerSample('N02', () => {
    spent += 700;
});

assert.equal(spent, 1400);

assert.deepEqual(
    query(`
        SELECT branch_id, warning_ratio
        FROM sewer_samples
        ORDER BY branch_id
    `),
    [['N01', 0.6], ['N02', 8.5]]
);

console.log('OK: Mõlemad proovitulemused on andmebaasis.');

// Taastame algseisu
database.reset();

assert.equal(database.tables.includes('companies'), false);

assert.deepEqual(
    query('SELECT COUNT(*) FROM stations'),
    [[6]]
);

database.close();

console.log('OK: Andmebaasi algseisu taastamine töötab.');
console.log('Kõik andmebaasimooduli testid läbitud!');