const REQUIRED_STATIONS = ['S04', 'S05'];

export function isFirstMissionSolved(queryResults) {
    if (!Array.isArray(queryResults) || queryResults.length !== 1) {
        return false;
    }

    const result = queryResults[0];

    if (result.columns.length !== 1 ||
        result.values.length !== REQUIRED_STATIONS.length) {
        return false;
    }

    const stations = result.values.map(row => row[0]).sort();

    return REQUIRED_STATIONS.every(
        (station, index) => station === stations[index]
    );
}

export class MissionEngine {
    #game;
    #phase;
    #protectionOrdered;

    constructor(game) {
        this.#game = game;
        this.reset();
    }

    reset() {
        this.#game.reset();
        this.#phase = 'intro';
        this.#protectionOrdered = false;

        return this.getState();
    }

    getState() {
        return {
            phase: this.#phase,
            protectionOrdered: this.#protectionOrdered
        };
    }

    startInvestigation() {
        if (this.#phase !== 'intro') {
            throw new Error('Uurimine on juba alanud.');
        }

        this.#phase = 'investigation';

        return this.getState();
    }

    submitResult(queryResults) {
        if (this.#phase !== 'investigation') {
            return false;
        }

        if (!isFirstMissionSolved(queryResults)) {
            return false;
        }

        this.#phase = 'decision';

        return true;
    }

    chooseProtection(orderProtection) {
        if (this.#phase !== 'decision' ||
            typeof orderProtection !== 'boolean') {
            throw new Error('Praegu ei saa seda otsust teha.');
        }

        if (orderProtection) {
            this.#game.applyAction({
                id: 'A01',
                cost: 1500,
                durationHours: 1,
                riskReduction: 15
            });
        }

        this.#protectionOrdered = orderProtection;
        this.#phase = 'completed';

        return this.getState();
    }
}