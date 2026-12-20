import assert from 'node:assert/strict';
import initSqlJs from 'sql.js';
import { collectSqlTechniques, SqlCoverage, SQL_TECHNIQUES } from '../src/sql-coverage.js';

const SQL = await initSqlJs();
const db = new SQL.Database();
const coverage = new SqlCoverage();
assert.equal(SQL_TECHNIQUES.length, 18);

function read(sql) {
    db.exec(sql);
    coverage.record(sql);
}

read("SELECT 'DISTINCT FROM WHERE INSERT UPDATE DELETE GROUP BY COUNT SUM IN LIKE' AS note, 1 AS \"LIMIT\"; -- AND OR");
assert.deepEqual(coverage.getState().used, ['SELECT']);
read('select count /* comment */ (*), sum(2) from (select 1);');
assert.deepEqual(coverage.getState().used, ['SELECT', 'FROM', 'COUNT', 'SUM']);
assert.throws(() => read('SELECT * FROM olematu WHERE 1=1;'));
assert.ok(!coverage.getState().used.includes('WHERE'));

assert.deepEqual(collectSqlTechniques('SELECT * FROM a JOIN b ON a.id=b.id;'),
    ['SELECT', 'FROM', 'Võrdlustehted']);
assert.deepEqual(collectSqlTechniques('SELECT * FROM a INNER /* note */ JOIN b ON a.id=b.id;'),
    ['SELECT', 'FROM', 'Võrdlustehted', 'INNER JOIN … ON']);
assert.deepEqual(collectSqlTechniques("SELECT 'COUNT(' AS x, \"SUM\" FROM t;"), ['SELECT', 'FROM']);
assert.ok(!collectSqlTechniques('INSERT INTO t VALUES (1);').includes('INSERT'));
assert.ok(collectSqlTechniques('INSERT INTO t VALUES (1);', 'INSERT').includes('INSERT'));
assert.ok(!collectSqlTechniques("UPDATE t SET x = 1;", 'UPDATE').includes('Võrdlustehted'));
assert.ok(collectSqlTechniques("UPDATE t SET x = 1 WHERE id = 2;", 'UPDATE').includes('Võrdlustehted'));
assert.ok(!collectSqlTechniques('DELETE FROM t;', 'UPDATE').includes('DELETE'));

coverage.reset();
assert.deepEqual(coverage.getState(), { used: [], missing: [...SQL_TECHNIQUES], total: 18, completedCount: 0 });
db.close();

console.log('OK: SQL-võtete arvestus eristab süntaksit, kommentaare, stringe ja lubatud muudatusi ning taastab algseisu.');
