const REQUIRED_STATIONS = ['S04', 'S05'];

const STATION_IDS = [
    'S01', 'S02', 'S03', 'S04', 'S05', 'S06'
];

function matchesRows(queryResults, expectedRows) {
    if (!Array.isArray(queryResults) || queryResults.length !== 1) {
        return false;
    }

    const result = queryResults[0];

    if (result.columns.length !== expectedRows[0].length ||
        result.values.length !== expectedRows.length) {
        return false;
    }

    return result.values.every((row, rowIndex) =>
        row.length === expectedRows[rowIndex].length &&
        row.every((value, columnIndex) =>
            value === expectedRows[rowIndex][columnIndex]
        )
    );
}

// Peatükk 1: kahjustatud seirejaamad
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

// Peatükk 2: reostusnäitajate analüüs
export function isPollutionAnalysisSolved(queryResults) {
    return matchesRows(queryResults, [
        ['CU', 3],
        ['NUT', 1]
    ]);
}

// Peatükk 2: kolm suurima kõrvalekaldega seirejaama
export function isStationAnalysisSolved(queryResults) {
    return matchesRows(queryResults, [
        ['S03', 'Puhasti väljalask', 6.8],
        ['S04', 'Linnalõik', 4.9],
        ['S05', 'Märgala', 2.4]
    ]);
}

export class MissionEngine {
    #game;
    #phase;
    #protectionOrdered;
    #checkedStations;
    #identifiedSubstance;
    #priorityStations;
    #dischargeStation;

    constructor(game) {
        this.#game = game;
        this.reset();
    }

    reset() {
        this.#game.reset();
        this.#phase = 'intro';
        this.#protectionOrdered = false;
        this.#checkedStations = new Set();
        this.#identifiedSubstance = null;
        this.#priorityStations = [];
        this.#dischargeStation = null;

        return this.getState();
    }

    getState() {
        return {
            phase: this.#phase,
            protectionOrdered: this.#protectionOrdered,
            checkedStations: [...this.#checkedStations],
            identifiedSubstance: this.#identifiedSubstance,
            priorityStations: [...this.#priorityStations],
            dischargeStation: this.#dischargeStation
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
        switch (this.#phase) {
            case 'investigation':
                if (!isFirstMissionSolved(queryResults)) {
                    return false;
                }

                this.#phase = 'decision';
                return true;

            case 'lab-analysis':
                if (!isPollutionAnalysisSolved(queryResults)) {
                    return false;
                }

                this.#identifiedSubstance =
                    queryResults[0].values[0][0];

                this.#phase = 'station-analysis';
                return true;

            case 'station-analysis':
                if (!isStationAnalysisSolved(queryResults)) {
                    return false;
                }

                this.#priorityStations =
                    queryResults[0].values.map(row => row[0]);

                this.#phase = 'station-control';
                return true;

            default:
                return false;
        }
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

        this.#phase = 'lab-analysis';

        return this.getState();
    }

    controlStation(stationId) {
        if (this.#phase !== 'station-control') {
            throw new Error('Praegu ei saa seirejaama kontrollida.');
        }

        if (!STATION_IDS.includes(stationId)) {
            throw new Error('Tundmatu seirejaam.');
        }

        if (this.#checkedStations.has(stationId)) {
            throw new Error('Seda seirejaama on juba kontrollitud.');
        }

        const correct = stationId === 'S03';

        this.#game.applyAction({
            id: correct ? 'plant' : `station-control-${stationId}`,
            cost: 600,
            durationHours: 1
        });

        this.#checkedStations.add(stationId);

        if (correct) {
            this.#dischargeStation = stationId;
            this.#phase = 'completed';
        }

        return correct;
    }
}