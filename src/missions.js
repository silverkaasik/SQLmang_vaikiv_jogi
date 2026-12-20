import { evaluateReport, REPORT_REASONS } from './report.js';

const REQUIRED_STATIONS = ['S04', 'S05'];

const STATION_IDS = [
    'S01', 'S02', 'S03', 'S04', 'S05', 'S06'
];

function matchesRows(queryResults, expectedRows, unordered = false) {
    if (!Array.isArray(queryResults) || queryResults.length !== 1) {
        return false;
    }

    const result = queryResults[0];

    if (result.columns.length !== expectedRows[0].length ||
        result.values.length !== expectedRows.length) {
        return false;
    }

    const rows = [...result.values];

    if (unordered) {
        rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
    }

    return rows.every((row, rowIndex) =>
        row.length === expectedRows[rowIndex].length &&
        row.every((value, columnIndex) =>
            value === expectedRows[rowIndex][columnIndex]
        )
    );
}

export function isFirstMissionSolved(queryResults) {
    return matchesRows(
        queryResults,
        REQUIRED_STATIONS.map(id => [id]),
        true
    );
}

export function isPollutionAnalysisSolved(queryResults) {
    return matchesRows(queryResults, [
        ['CU', 3],
        ['NUT', 1]
    ]);
}

export function isStationAnalysisSolved(queryResults) {
    return matchesRows(queryResults, [
        ['S03', 'Puhasti väljalask', 6.8],
        ['S04', 'Linnalõik', 4.9],
        ['S05', 'Märgala', 2.4]
    ]);
}

export function isCompanyAnalysisSolved(queryResults) {
    return matchesRows(queryResults, [
        ['C01', 'NordMetal', 'N02'],
        ['C02', 'Kivijõe Keemiatööstus', 'N01']
    ], true);
}

export function isSewerAnalysisSolved(queryResults) {
    return matchesRows(queryResults, [
        ['N02', 8.5]
    ]);
}

export class MissionEngine {
    #game;
    #database;
    #phase;
    #protectionOrdered;
    #checkedStations;
    #identifiedSubstance;
    #priorityStations;
    #dischargeStation;
    #candidateCompanies;
    #sampledBranches;
    #suspectCompany;
    #reportPreviousPhase;
    #reportResult;

    constructor(game, database = null) {
        this.#game = game;
        this.#database = database;

        this.reset();
    }

    setDatabase(database) {
        if (this.#phase !== 'intro') {
            throw new Error('Andmebaasi saab ühendada enne uurimise algust.');
        }

        this.#database = database;
    }

    reset() {
        this.#game.reset();
        this.#database?.reset();

        this.#phase = 'intro';
        this.#protectionOrdered = false;
        this.#checkedStations = new Set();
        this.#identifiedSubstance = null;
        this.#priorityStations = [];
        this.#dischargeStation = null;
        this.#candidateCompanies = [];
        this.#sampledBranches = new Set();
        this.#suspectCompany = null;
        this.#reportPreviousPhase = null;
        this.#reportResult = null;

        return this.getState();
    }

    #syncDeadline() {
        if (this.#game.getState().finished &&
            !['intro', 'report', 'ended'].includes(this.#phase)) {
            this.#reportPreviousPhase = this.#phase;
            this.#phase = 'report';
        }
    }

    getState() {
        this.#syncDeadline();
        return {
            phase: this.#phase,
            protectionOrdered: this.#protectionOrdered,
            checkedStations: [...this.#checkedStations],
            identifiedSubstance: this.#identifiedSubstance,
            priorityStations: [...this.#priorityStations],
            dischargeStation: this.#dischargeStation,
            candidateCompanies: [...this.#candidateCompanies],
            sampledBranches: [...this.#sampledBranches],
            suspectCompany: this.#suspectCompany,
            reportResult: this.#reportResult ? structuredClone(this.#reportResult) : null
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
        this.#syncDeadline();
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

            case 'company-analysis':
                if (!isCompanyAnalysisSolved(queryResults)) {
                    return false;
                }

                this.#candidateCompanies =
                    queryResults[0].values.map(row => row[0]);

                this.#phase = 'sewer-sampling';
                return true;

            case 'sewer-sampling':
                if (!this.#sampledBranches.has('N02') ||
                    !isSewerAnalysisSolved(queryResults)) {
                    return false;
                }

                this.#phase = 'company-selection';
                return true;

                case 'inspection-analysis': {
    const expected = this.#database.executeQuery(`
        SELECT log_code, event_time, description
        FROM inspection_logs
        WHERE company_id = 'C01'
        AND log_code LIKE 'H-%'
        ORDER BY event_time, log_code
    `);

    if (!matchesRows(queryResults, expected[0].values)) {
        return false;
    }

    this.#database.registerInspectionEvidence();

    this.#phase = 'evidence-registration';

    return true;
}

            case 'plan-cost':
            case 'plan-final-cost': {
                const expected = this.#database.executeQuery(`
                    SELECT SUM(a.cost)
                    FROM response_plan AS p
                    INNER JOIN action_catalog AS a ON p.action_id = a.id
                    WHERE p.status = 'draft';
                `);
                if (!matchesRows(queryResults, expected[0].values)) {
                    return false;
                }
                this.#phase = this.#phase === 'plan-cost'
                    ? 'plan-delete'
                    : 'plan-ready';
                return true;
            }

            default:
                return false;
        }
    }

    chooseProtection(orderProtection) {
        this.#syncDeadline();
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
        this.#syncDeadline();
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

        const action = {
            id: correct ? 'plant' : `station-control-${stationId}`,
            cost: 600,
            durationHours: 1
        };

        if (correct) {
            this.#database.unlockChapter3(() => {
                this.#game.applyAction(action);
            });
        } else {
            this.#game.applyAction(action);
        }

        this.#checkedStations.add(stationId);

        if (correct) {
            this.#dischargeStation = stationId;
            this.#phase = 'company-analysis';
        }

        return correct;
    }

    collectSewerSample(branchId) {
        this.#syncDeadline();
        if (!['sewer-sampling', 'company-selection'].includes(this.#phase)) {
            throw new Error('Praegu ei saa veeproove tellida.');
        }

        if (!['N01', 'N02'].includes(branchId)) {
            throw new Error('Tundmatu kanalisatsiooniharu.');
        }

        if (this.#sampledBranches.has(branchId)) {
            throw new Error('See proov on juba tellitud.');
        }

        this.#database.collectSewerSample(branchId, () => {
            this.#game.applyAction({
                id: `sample-${branchId}`,
                cost: 700,
                durationHours: 1
            });
        });

        this.#sampledBranches.add(branchId);

        return this.getState();
    }

    chooseCompany(companyId) {
        this.#syncDeadline();
        if (this.#phase !== 'company-selection') {
            throw new Error('Praegu ei saa ettevõtet valida.');
        }

        if (!this.#candidateCompanies.includes(companyId)) {
            throw new Error('Ettevõte ei kuulu kahtlusaluste hulka.');
        }

        if (companyId !== 'C01') {
            return false;
        }

        this.#suspectCompany = companyId;
        this.#phase = 'company-inspection';

        return true;
    }

 registerEvidence(sql) {
  this.#syncDeadline();
  if (this.#phase !== 'evidence-registration') {
    throw new Error('Tõendite registreerimine ei ole praegu lubatud.');
  }

  const result = this.#database.executeEvidenceInsert(sql);

  if (result.registered === result.available) {
    this.#database.unlockResponsePlan();
    this.#phase = 'plan-insert';
  }

  return result;
}
   
changeResponsePlan(sql) {
    this.#syncDeadline();
    const modes = {
        'plan-insert': 'insert',
        'plan-delete': 'delete',
        'plan-ready': 'approve'
    };

    const mode = modes[this.#phase];
    if (!mode) {
        throw new Error('Reageerimisplaani ei saa praegu muuta.');
    }

    const result = this.#database.executePlanChange(sql, mode);

    if (mode === 'insert' && ['A02', 'A03', 'A90'].every(id => result.actionIds.includes(id))) {
        this.#phase = 'plan-cost';
    } else if (mode === 'delete') {
        this.#phase = 'plan-final-cost';
    } else if (mode === 'approve' &&
        ['A02', 'A03'].every(id => result.approvedIds.includes(id))) {
        this.#phase = 'plan-execute';
    }

    return result;
}

executeResponsePlan() {
    this.#syncDeadline();
    if (this.#phase !== 'plan-execute') {
        throw new Error('Reageerimisplaan ei ole käivitamiseks valmis.');
    }

    // Andmebaas kontrollib plaani sisu ja tõendeid ning määrab tegelikud kulud.
    const actions = this.#database.getApprovedResponsePlan();
    const before = this.#game.getState();
    const total = actions.reduce((sum, action) => sum + action.cost, 0);
    const hours = actions.reduce((sum, action) => sum + action.durationHours, 0);

    if (total > before.budget) {
        throw new Error('Eelarvest ei piisa kogu reageerimisplaani jaoks.');
    }
    if (hours > before.hoursRemaining || before.finished) {
        throw new Error('Kogu reageerimisplaan ei mahu ajapiirangusse.');
    }

    // Järjekord A02 → A03: risk kasvab kuni peatamiseni,
    // kuid mitte pärast seda. Kui andmebaas ei salvesta tulemusi, taastatakse ka mänguseis.
    this.#game.applyActions(actions, () => {
        this.#database.completeResponsePlan();
    });
    this.#phase = 'response-completed';
    return this.getState();
}

openReport() {
    this.#syncDeadline();
    if (this.#phase === 'report') {
        return this.getState();
    }
    if (['intro', 'ended'].includes(this.#phase)) {
        throw new Error('Lõpparuannet ei saa praegu avada.');
    }

    this.#reportPreviousPhase = this.#phase;
    this.#phase = 'report';
    return this.getState();
}

cancelReport() {
    if (this.#phase !== 'report' || this.#game.getState().finished) {
        throw new Error('Uurimise juurde tagasi minna ei saa.');
    }

    this.#phase = this.#reportPreviousPhase;
    this.#reportPreviousPhase = null;
    return this.getState();
}

getReportOptions() {
    const tables = this.#database?.tables ?? [];
    const read = (table, sql) => tables.includes(table)
        ? this.#database.executeQuery(sql)[0]?.values ?? []
        : [];
    return {
        substances: read('substances', 'SELECT code, name FROM substances ORDER BY code;'),
        stations: read('stations', 'SELECT id, name FROM stations ORDER BY id;'),
        companies: read('companies', 'SELECT id, name FROM companies ORDER BY id;'),
        reasons: REPORT_REASONS.map(row => [...row]),
        evidence: read('case_evidence', `
            SELECT a.id, a.description
            FROM case_evidence AS c
            INNER JOIN available_evidence AS a ON a.id = c.evidence_id
            ORDER BY a.id;
        `)
    };
}

submitReport(report) {
    this.#syncDeadline();
    if (this.#phase !== 'report') {
        throw new Error('Lõpparuannet ei saa praegu esitada.');
    }

    const options = this.getReportOptions();
    const knownOrUnknown = (value, rows) =>
        value === 'unknown' || rows.some(row => row[0] === value);
    if (!report ||
        !knownOrUnknown(report.substanceCode, options.substances) ||
        !knownOrUnknown(report.stationId, options.stations) ||
        !knownOrUnknown(report.companyId, options.companies) ||
        !options.reasons.some(row => row[0] === report.reason) ||
        !Array.isArray(report.evidenceIds) ||
        new Set(report.evidenceIds).size !== report.evidenceIds.length ||
        report.evidenceIds.some(id => !options.evidence.some(row => row[0] === id))) {
        throw new Error('Aruanne sisaldab tundmatuid andmeid või registreerimata tõendeid.');
    }

    this.#reportResult = evaluateReport(report, this.#game.getState());
    this.#game.finish();
    this.#phase = 'ended';
    this.#reportPreviousPhase = null;
    return this.getState();
}

inspectCompany() {
    this.#syncDeadline();
    if (this.#phase !== 'company-inspection') {
        throw new Error('Praegu ei saa ettevõtet kontrollida.');
    }

    this.#database.unlockChapter4(this.#suspectCompany, () => {
        this.#game.applyAction({
            id: 'inspection',
            cost: 1000,
            durationHours: 2
        });
    });

    this.#phase = 'inspection-analysis';

    return this.getState();
}

}