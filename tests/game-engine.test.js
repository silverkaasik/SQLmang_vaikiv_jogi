import assert from 'node:assert/strict';
import { GameEngine } from '../src/game-engine.js';

const game = new GameEngine();
const initial = game.getState();

assert.equal(initial.date, '18.06.2027');
assert.equal(initial.time, '08.00');
assert.equal(initial.budget, 12000);
assert.equal(initial.risk, 20);
assert.equal(initial.hoursRemaining, 12);

console.log('OK: Mängu algseis on korrektne.');

game.applyAction({
    id: 'A01',
    cost: 1500,
    durationHours: 1,
    riskReduction: 15
});

assert.equal(game.getState().time, '09.00');
assert.equal(game.getState().budget, 10500);
assert.equal(game.getState().risk, 10);

console.log('OK: Kaitsetegevus kulutab ressursse ja vähendab riski.');

const before = game.getState();

assert.throws(() => game.applyAction({
    id: 'A01',
    cost: 1500,
    durationHours: 1
}), /juba tehtud/);

assert.throws(() => game.applyAction({
    id: 'expensive',
    cost: 20000,
    durationHours: 1
}), /Eelarvest ei piisa/);

assert.throws(() => game.applyAction({
    id: 'long',
    cost: 0,
    durationHours: 12
}), /ajapiirangu/);

assert.throws(() => game.applyAction({
    id: 'invalid',
    cost: -100,
    durationHours: 1
}), /Vigased/);

assert.deepEqual(game.getState(), before);

console.log('OK: Lubamatud tegevused ei muuda mänguseisu.');

game.applyAction({ id: 'plant', cost: 600, durationHours: 1 });
game.applyAction({ id: 'N01', cost: 700, durationHours: 1 });
game.applyAction({ id: 'N02', cost: 700, durationHours: 1 });
game.applyAction({ id: 'inspection', cost: 1000, durationHours: 2 });

game.applyAction({
    id: 'A02',
    cost: 3000,
    durationHours: 2,
    stopsSource: true
});

assert.equal(game.getState().sourceStopped, true);
assert.equal(game.getState().risk, 45);

game.applyAction({
    id: 'A03',
    cost: 600,
    durationHours: 1
});

assert.equal(game.getState().time, '17.00');
assert.equal(game.getState().budget, 3900);
assert.equal(game.getState().risk, 45);

console.log('OK: Näidisläbimängu aja-, raha- ja riskiarvestus klapib.');

game.applyAction({
    id: 'wait',
    cost: 0,
    durationHours: 3
});

assert.equal(game.getState().time, '20.00');
assert.equal(game.getState().finished, true);

assert.throws(() => game.applyAction({
    id: 'late',
    cost: 0,
    durationHours: 1
}), /lõppenud/);

console.log('OK: Tähtaeg lõpetab tegevused.');

game.reset();

assert.deepEqual(game.getState(), initial);

console.log('OK: Mängu algseisu taastamine töötab.');
// Terve tegevuste pakett peab ebaõnnestuma ilma osalise mõjuta.
const batch = [
    { id: 'A02', cost: 3000, durationHours: 2, stopsSource: true },
    { id: 'A03', cost: 600, durationHours: 1 }
];
for (const setup of [
    { id: 'kulu', cost: 8700, durationHours: 1 },
    { id: 'aeg', cost: 0, durationHours: 10 }
]) {
    game.reset();
    game.applyAction(setup);
    const beforeBatch = game.getState();
    assert.throws(() => game.applyActions(batch));
    assert.deepEqual(game.getState(), beforeBatch);
}
game.reset();
assert.throws(() => game.applyActions(batch, () => {
    throw new Error('Andmebaasi salvestamine ebaõnnestus.');
}));
assert.deepEqual(game.getState(), initial);
game.applyActions(batch);
assert.equal(game.getState().sourceStopped, true);
assert.equal(game.getState().risk, 30);
assert.equal(game.getState().elapsedHours, 3);
assert.equal(game.getState().budget, 8400);
console.log('OK: Tegevuste pakett on atomaarne, kaasa arvatud eelarve-, aja- ja salvestusvead.');

console.log('Kõik mängumootori testid läbitud!');