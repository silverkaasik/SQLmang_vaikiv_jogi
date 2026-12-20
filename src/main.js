import './style.css';
import { createDatabase } from './db.js';
import { GameEngine } from './game-engine.js';
import { MissionEngine } from './missions.js';
import { createStationMap } from './map.js';
import { SqlCoverage, SQL_TECHNIQUES } from './sql-coverage.js';

const tableList = document.querySelector('#table-list');
const queryForm = document.querySelector('#query-form');
const runButton = document.querySelector('#run-query');
const results = document.querySelector('#results');
const status = document.querySelector('#status');
let queryEditor = null;

const resetButton = document.querySelector('#reset-game');
const startButton = document.querySelector('#start-investigation');

const introPanel = document.querySelector('#intro-panel');
const introStatus = document.querySelector('#intro-status');
const workspace = document.querySelector('#workspace');
const gameLayout = document.querySelector('#game-layout');
const coverage = new SqlCoverage();

const missionPanel = document.querySelector('#mission-panel');
const missionHeading = document.querySelector('#mission-heading');
const missionTask = document.querySelector('#mission-task');
const missionFeedback = document.querySelector('#mission-feedback');

const decisionPanel = document.querySelector('#decision-panel');
const labTask = document.querySelector('#lab-task');
const stationTask = document.querySelector('#station-task');
const companyTask = document.querySelector('#company-task');
const sewerTask = document.querySelector('#sewer-task');
const sewerControls = document.querySelector('#sewer-controls');
const companySelection = document.querySelector('#company-selection-panel');
const missionCompleted = document.querySelector('#mission-completed');

const mapPanel = document.querySelector('#map-panel');
const mapControls = document.querySelector('#map-controls');
const confirmStation = document.querySelector('#confirm-station');
const selectedStationText = document.querySelector('#selected-station');

const sampleN01 = document.querySelector('#sample-n01');
const sampleN02 = document.querySelector('#sample-n02');
const sampleStatus = document.querySelector('#sample-status');

const game = new GameEngine();
const missions = new MissionEngine(game);

const inspectionControl = document.getElementById('inspection-control');
const inspectionTask = document.getElementById('inspection-task');
const inspectButton = document.getElementById('inspect-company');
const evidencePanel = document.getElementById('evidence-panel');
const evidenceList = document.getElementById('evidence-list');
const evidenceRegistrationTask =
  document.getElementById('evidence-registration-task');

const registeredEvidencePanel =
  document.getElementById('registered-evidence-panel');

const registeredEvidenceList =
  document.getElementById('registered-evidence-list');

const evidenceProgress =
  document.getElementById('evidence-progress');

const responsePlanPanel = document.getElementById('response-plan-panel');
const responsePlanRows = document.getElementById('response-plan-rows');
const responsePlanSummary = document.getElementById('response-plan-summary');
const executePlanButton = document.getElementById('execute-response-plan');
const openReportButton = document.getElementById('open-report');
const reportPanel = document.getElementById('report-panel');
const reportForm = document.getElementById('report-form');
const reportResultPanel = document.getElementById('report-result');
const reportEvidenceOptions = document.getElementById('report-evidence-options');
const cancelReportButton = document.getElementById('cancel-report');
const reportError = document.getElementById('report-error');
const reportFields = {
    substanceCode: document.getElementById('report-substance'),
    stationId: document.getElementById('report-station'),
    companyId: document.getElementById('report-company'),
    reason: document.getElementById('report-reason')
};
const planPhases = [
    'plan-insert', 'plan-cost', 'plan-delete', 'plan-final-cost',
    'plan-ready', 'plan-execute', 'response-completed'
];

let database = null;
let selectedStation = null;

const stationMap = createStationMap(
    document.querySelector('#station-map'),
    (stationId) => {
        selectedStation = stationId;
        renderMission();
    }
);

const queryPhases = [
  'investigation',
  'lab-analysis',
  'station-analysis',
  'company-analysis',
  'sewer-sampling',
  'inspection-analysis',
  'plan-cost',
  'plan-final-cost'
];

let renderedSchemaKey = '';

// Optional practice prompts use tables available from the beginning of the game.
const practicePrompts = {
    SELECT: 'Kuva teadete registri veerud.',
    FROM: 'Loe tabelist reports andmeid.',
    DISTINCT: 'Leia kordusteta loomagrupid tabelist reports.',
    WHERE: 'Filtreeri reports-tabelist ühe päeva teateid.',
    'Võrdlustehted': 'Leia river_samples read, mille warning_ratio on suurem kui 1.',
    AND: 'Filtreeri teateid korraga kuupäeva ja loomarühma järgi.',
    OR: 'Leia teated kalade või veelindude kohta.',
    IN: 'Vali reports-tabelist jaamad S04 ja S05 IN-tingimusega.',
    LIKE: 'Leia reports-tabelist jaamatunnused, mis algavad S0-ga.',
    'ORDER BY': 'Järjesta river_samples read warning_ratio järgi.',
    LIMIT: 'Kuva ainult kolm kõrgeimat hoiatussuhtarvu.',
    'INNER JOIN … ON': 'Ühenda reports ja stations seirejaama tunnuse järgi.',
    COUNT: 'Loenda tabelis reports olevad teated.',
    SUM: 'Arvuta action_catalog tabelis tegevuste kogumaksumus (tabel avaneb 5. peatükis).',
    'GROUP BY': 'Loenda teated loomarühmade kaupa.',
    INSERT: 'Registreeri tõendeid ja lisa tegevused plaani vastavas etapis.',
    UPDATE: 'Kinnita plaani mustandid vastavas etapis.',
    DELETE: 'Eemalda plaanist ebasobiv mustand vastavas etapis.'
};

function renderCoverageList(element, state, showPractice = false) {
    element.replaceChildren();
    for (const technique of SQL_TECHNIQUES) {
        const used = state.used.includes(technique);
        const item = document.createElement('li');
        item.className = used ? 'coverage-used' : 'coverage-missing';
        const label = document.createElement('span');
        label.textContent = (used ? '✓ ' : '○ ') + technique;
        label.setAttribute('aria-label', technique + (used ? ': kasutatud' : ': kasutamata'));
        item.append(label);
        if (!used && showPractice) {
            const hint = document.createElement('small');
            hint.textContent = practicePrompts[technique];
            item.append(hint);
        }
        element.append(item);
    }
}

function renderCoverage() {
    const state = coverage.getState();
    document.getElementById('coverage-heading').textContent =
        `SQL-võtted (${state.completedCount}/${state.total})`;
    document.getElementById('coverage-progress').value = state.completedCount;
    renderCoverageList(document.getElementById('coverage-list'), state, true);
}

function setMissionFeedback(message, kind = 'success') {
    missionFeedback.textContent = message;
    missionFeedback.dataset.kind = kind;
}

function renderTableList() {
    const schema = database.getSchema();
    const schemaKey = JSON.stringify(schema);
    if (renderedSchemaKey === schemaKey) {
        return;
    }
    renderedSchemaKey = schemaKey;
    queryEditor.setSchema(schema);

    const opened = new Set(
        [...tableList.querySelectorAll('details[open]')].map(element => element.dataset.table)
    );
    tableList.replaceChildren();

    for (const table of schema) {
        const item = document.createElement('li');
        const details = document.createElement('details');
        details.dataset.table = table.name;
        details.open = opened.has(table.name);

        const heading = document.createElement('summary');
        heading.textContent = table.name;
        details.append(heading);

        const columns = document.createElement('ul');
        columns.className = 'schema-columns';
        for (const column of table.columns) {
            const row = document.createElement('li');
            const name = document.createElement('code');
            name.textContent = column.name;
            const type = document.createElement('span');
            type.className = 'schema-type';
            const tags = [];
            if (column.primaryKey) tags.push('PK');
            if (table.foreignKeys.some(key => key.column === column.name)) tags.push('FK');
            type.textContent = (column.type || 'määramata') +
                (tags.length ? ' · ' + tags.join(', ') : '');
            row.append(name, type);
            columns.append(row);
        }
        details.append(columns);

        if (table.foreignKeys.length) {
            const relations = document.createElement('ul');
            relations.className = 'schema-relations';
            for (const key of table.foreignKeys) {
                const relation = document.createElement('li');
                relation.textContent = `${key.column} → ${key.targetTable}.${key.targetColumn}`;
                relations.append(relation);
            }
            details.append(relations);
        }
        item.append(details);
        tableList.append(item);
    }
}

function renderGameState() {
    const state = game.getState();

    document.querySelector('#game-date').textContent = state.date;
    document.querySelector('#game-time').textContent = state.time;

    document.querySelector('#game-budget').textContent =
        state.budget.toLocaleString('et-EE') + ' €';

    document.querySelector('#game-risk').textContent =
        state.risk + '/100';

    document.querySelector('#game-hours').textContent =
        state.hoursRemaining + ' h';
}

function renderEvidence() {
  evidenceList.replaceChildren();

  if (evidencePanel.hidden || !database) {
    return;
  }

  const queryResults = database.executeQuery(`
    SELECT id, description, source
    FROM available_evidence
    ORDER BY id;
  `);

  for (const [id, description, source] of queryResults[0]?.values ?? []) {
    const item = document.createElement('li');

    item.textContent = `${id} – ${description} (${source})`;

    evidenceList.appendChild(item);
  }
}

function renderRegisteredEvidence() {
  registeredEvidenceList.replaceChildren();
  evidenceProgress.textContent = '';

  if (registeredEvidencePanel.hidden || !database) {
    return;
  }

  const registered = database.executeQuery(`
    SELECT a.id, a.description
    FROM case_evidence AS c
    INNER JOIN available_evidence AS a
      ON c.evidence_id = a.id
    ORDER BY a.id;
  `)[0]?.values ?? [];

  const total = database.executeQuery(`
    SELECT COUNT(*) FROM available_evidence;
  `)[0].values[0][0];

  evidenceProgress.textContent =
    `Registreeritud tõendid: ${registered.length}/${total}`;

  for (const [id, description] of registered) {
    const item = document.createElement('li');
    item.textContent = `${id} – ${description}`;
    registeredEvidenceList.appendChild(item);
  }
}

function renderResponsePlan(phase) {
    responsePlanPanel.hidden = !planPhases.includes(phase);
    responsePlanRows.replaceChildren();
    responsePlanSummary.textContent = '';

    if (responsePlanPanel.hidden || !database) {
        return;
    }

    for (const taskPhase of planPhases) {
        document.getElementById(taskPhase + '-task').hidden = phase !== taskPhase;
    }

    const rows = database.executeQuery(`
        SELECT p.action_id, a.name, p.company_id, a.cost, a.duration_hours, p.status
        FROM response_plan AS p
        INNER JOIN action_catalog AS a ON p.action_id = a.id
        ORDER BY p.action_id;
    `)[0]?.values ?? [];

    let total = 0;
    let hours = 0;
    for (const [id, name, company, cost, duration, status] of rows) {
        const tr = responsePlanRows.insertRow();
        for (const value of [
            id, name, company ?? '—', cost.toLocaleString('et-EE') + ' €',
            duration + ' h', ({ draft: 'Mustand', approved: 'Kinnitatud', completed: 'Sooritatud' })[status] ?? status
        ]) {
            tr.insertCell().textContent = value;
        }
        total += cost;
        hours += duration;
    }
    const state = game.getState();
    const completed = phase === 'response-completed';
    const fits = total <= state.budget && hours <= state.hoursRemaining;
    responsePlanSummary.textContent = completed
        ? `Tegevustele kulus ${total.toLocaleString('et-EE')} € ja ${hours} h.`
        : `Kogumaksumus: ${total.toLocaleString('et-EE')} € · Ajakulu: ${hours} h. ` +
            (fits ? 'Plaan mahub eelarvesse ja ajapiirangusse.'
                : 'Plaan ületab vaba eelarvet või aega.');
    responsePlanSummary.classList.toggle('error', !completed && !fits);
}

function renderReport(state) {
    const isReport = state.phase === 'report';
    const isEnded = state.phase === 'ended';
    reportPanel.hidden = !isReport;
    reportResultPanel.hidden = !isEnded;
    openReportButton.hidden = ['intro', 'report', 'ended'].includes(state.phase);

    if (isReport) {
        const options = missions.getReportOptions();
        const fill = (element, rows, unknown = true) => {
            element.replaceChildren();
            if (unknown) {
                element.add(new Option('Ei ole tuvastatud', 'unknown'));
            }
            for (const [id, label] of rows) {
                element.add(new Option(unknown ? `${id} – ${label}` : label, id));
            }
        };
        fill(reportFields.substanceCode, options.substances);
        fill(reportFields.stationId, options.stations);
        fill(reportFields.companyId, options.companies);
        fill(reportFields.reason, options.reasons, false);

        reportEvidenceOptions.replaceChildren();
        if (!options.evidence.length) {
            reportEvidenceOptions.textContent = 'Uurimistoimikus pole registreeritud tõendeid.';
        }
        for (const [id, description] of options.evidence) {
            const label = document.createElement('label');
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.name = 'evidence';
            checkbox.value = id;
            label.append(checkbox, document.createTextNode(`${id} – ${description}`));
            reportEvidenceOptions.append(label);
        }

        const deadlineReached = game.getState().finished;
        document.getElementById('report-deadline').textContent = deadlineReached
            ? 'Uurimise tähtaeg on saabunud. Esita aruanne kogutud andmete põhjal.'
            : 'Koosta uurimise kokkuvõte. Tõendamata vastused võid jätta tuvastamata.';
        document.getElementById('report-submit-guide').textContent = deadlineReached
            ? 'Aruande esitamisel mäng lõpeb.'
            : 'Aruande esitamisel uurimine lõpeb. Kui soovid veel andmeid kontrollida, naase uurimise juurde.';
        const skills = coverage.getState();
        document.getElementById('report-coverage-guide').textContent = skills.missing.length
            ? `SQL-võtteid kasutatud ${skills.completedCount}/${skills.total}. Puudu: ${skills.missing.join(', ')}. ` +
              (deadlineReached ? 'Täielik SQL-oskuste katvus jäi saavutamata.' :
                  'Soovi korral naase uurimise juurde ja harjuta puuduvaid võtteid.')
            : 'Kõik 18 kohustuslikku SQL-võtet on kasutatud.';
        cancelReportButton.hidden = deadlineReached;
        reportError.textContent = '';
        return;
    }

    if (!isEnded) {
        return;
    }

    const skills = coverage.getState();
    document.getElementById('result-coverage').textContent =
        `${skills.completedCount}/${skills.total} SQL-võtet kasutatud. ` +
        (skills.missing.length ? 'Õppeülesande SQL-katvus on osaline.' : 'Õppeülesande SQL-katvus on täielik.') +
        ' SQL-oskuste katvus on uurimise tulemusest eraldi.';
    renderCoverageList(document.getElementById('result-coverage-list'), skills);
    const result = state.reportResult;
    const outcome = document.getElementById('result-outcome');
    outcome.textContent = result.title;
    outcome.className = 'outcome-' + result.outcome;
    document.getElementById('result-explanation').textContent = result.explanation;

    const stats = result.statistics;
    const statsElement = document.getElementById('result-stats');
    statsElement.replaceChildren();
    for (const [label, value] of [
        ['Lõpuaeg', stats.time],
        ['Kulutatud aeg', stats.elapsedHours + ' h'],
        ['Kulutatud raha', stats.spent.toLocaleString('et-EE') + ' €'],
        ['Allesjäänud eelarve', stats.budget.toLocaleString('et-EE') + ' €'],
        ['Keskkonnarisk', stats.risk + '/100'],
        ['Reostusallikas', stats.sourceStopped ? 'Peatatud' : 'Peatamata']
    ]) {
        const item = document.createElement('div');
        const key = document.createElement('span');
        key.textContent = label;
        const val = document.createElement('strong');
        val.textContent = value;
        item.append(key, val);
        statsElement.append(item);
    }

    const fillList = (element, values) => {
        element.replaceChildren();
        for (const value of values) {
            const item = document.createElement('li');
            item.textContent = value;
            element.append(item);
        }
    };
    const options = missions.getReportOptions();
    const labelFor = (id, rows) => rows.find(row => row[0] === id)?.[1] ?? 'Ei ole tuvastatud';
    const report = result.report;
    fillList(document.getElementById('result-answers'), [
        'Saasteaine: ' + labelFor(report.substanceCode, options.substances),
        'Väljalaskepunkt: ' + labelFor(report.stationId, options.stations),
        'Ettevõte: ' + labelFor(report.companyId, options.companies),
        'Põhjus: ' + labelFor(report.reason, options.reasons),
        'Tõendid: ' + (report.evidenceIds.join(', ') || 'Puuduvad')
    ]);

    const checks = document.getElementById('result-checks');
    checks.replaceChildren();
    for (const check of result.checks) {
        const item = document.createElement('li');
        item.className = check.passed ? 'check-passed' : 'check-unmet';
        item.textContent = (check.passed ? 'Täidetud – ' : 'Täitmata – ') + check.label;
        checks.append(item);
    }

    const actionNames = {
        A01: 'Varajane järve ja märgala kaitse',
        plant: 'Reoveepuhasti kontroll',
        'sample-N01': 'Kanalisatsiooniproov N01',
        'sample-N02': 'Kanalisatsiooniproov N02',
        inspection: 'Ettevõtte kontroll',
        A02: 'Reostusallika peatamine',
        A03: 'Järelkontroll'
    };
    const actionLabels = stats.completedActions.map(id =>
        actionNames[id] ?? (id.startsWith('station-control-')
            ? 'Seirejaama kontroll ' + id.slice('station-control-'.length)
            : id)
    );
    fillList(document.getElementById('result-actions'),
        actionLabels.length ? actionLabels : ['Tegevusi ei sooritatud.']);
}

function renderMission() {
    const state = missions.getState();

    const chapterTwo = [
        'lab-analysis',
        'station-analysis',
        'station-control'
    ].includes(state.phase);

    const chapterThree = [
  'company-analysis',
  'sewer-sampling',
  'company-selection'
].includes(state.phase);

const chapterFour = [
  'company-inspection',
  'inspection-analysis',
  'evidence-registration',
  'completed'
].includes(state.phase);

    const chapterFive = planPhases.includes(state.phase);
    const chapterSix = ['report', 'ended'].includes(state.phase);

    introPanel.hidden = state.phase !== 'intro';
    gameLayout.hidden = state.phase === 'intro';
    gameLayout.classList.toggle('report-layout', chapterSix);
    workspace.hidden = state.phase === 'intro' || chapterSix;
    missionFeedback.hidden = chapterSix;
    if (database) {
        runButton.disabled = chapterSix;
    }
    missionPanel.hidden = state.phase === 'intro';
    renderCoverage();

if (chapterSix) {
  missionHeading.textContent = 'Peatükk 6 – Lõpparuanne';
} else if (chapterFive) {
  missionHeading.textContent = 'Peatükk 5 – Reostuse peatamine';
} else if (chapterFour) {
  missionHeading.textContent =
    'Peatükk 4 – Vastuolulised dokumendid';
} else if (chapterThree) {
  missionHeading.textContent =
    'Peatükk 3 – Reostusahela jälitamine';

    } else if (chapterTwo) {
        missionHeading.textContent =
            'Peatükk 2 – Laborianalüüsid';

    } else {
        missionHeading.textContent =
            'Peatükk 1 – Esimesed ohumärgid';
    }

    missionTask.hidden = state.phase !== 'investigation';
    decisionPanel.hidden = state.phase !== 'decision';
    labTask.hidden = state.phase !== 'lab-analysis';
    stationTask.hidden = state.phase !== 'station-analysis';
    companyTask.hidden = state.phase !== 'company-analysis';
    sewerTask.hidden = state.phase !== 'sewer-sampling';
    inspectionControl.hidden =
  state.phase !== 'company-inspection';

inspectionTask.hidden =
  state.phase !== 'inspection-analysis';

evidencePanel.hidden = ![
  'inspection-analysis',
  'evidence-registration',
  'completed'
].includes(state.phase);

evidenceRegistrationTask.hidden =
  state.phase !== 'evidence-registration';

registeredEvidencePanel.hidden = ![
  'evidence-registration',
  'completed'
].includes(state.phase);
renderEvidence();
renderRegisteredEvidence();
renderResponsePlan(state.phase);
renderReport(state);

    const canSample = [
        'sewer-sampling',
        'company-selection'
    ].includes(state.phase);

    sewerControls.hidden = !canSample;

    companySelection.hidden =
        state.phase !== 'company-selection';

    mapPanel.hidden = !chapterTwo && !chapterThree && !chapterFour;
    mapControls.hidden = state.phase !== 'station-control';

    missionCompleted.hidden = state.phase !== 'completed';

    document.querySelector('#identified-substance').textContent =
        state.identifiedSubstance ?? '';

    stationMap.render(state, selectedStation);

    selectedStationText.textContent = selectedStation
        ? `Valitud seirejaam: ${selectedStation}`
        : 'Vali kaardilt kontrollitav seirejaam.';

    confirmStation.disabled =
        state.phase !== 'station-control' ||
        !selectedStation ||
        state.checkedStations.includes(selectedStation);

    sampleN01.disabled =
        !canSample || state.sampledBranches.includes('N01');

    sampleN02.disabled =
        !canSample || state.sampledBranches.includes('N02');

    sampleStatus.textContent = state.sampledBranches.length
        ? `Tellitud proovid: ${state.sampledBranches.join(', ')}`
        : 'Veeproove pole veel tellitud.';

   if (state.phase === 'completed') {
  missionCompleted.textContent =
    'Kõik avastatud tõendid on uurimistoimikusse registreeritud. ' +
    'Järgmisena tuleb koostada reostuse peatamise plaan.';
}   
}

function renderResults(queryResults) {
    results.replaceChildren();

    for (const result of queryResults) {
        const table = document.createElement('table');
        const thead = table.createTHead();
        const header = thead.insertRow();

        for (const column of result.columns) {
            const th = document.createElement('th');
            th.textContent = column;
            header.appendChild(th);
        }

        const tbody = table.createTBody();

        for (const row of result.values) {
            const tr = tbody.insertRow();

            for (const value of row) {
                const td = tr.insertCell();

                td.textContent = value === null
                    ? 'NULL'
                    : String(value);
            }
        }

        results.appendChild(table);
    }
}

function chooseProtection(choice) {
    try {
        missions.chooseProtection(choice);

        setMissionFeedback(choice
            ? 'Kaitsetegevus on tellitud. Alusta laborianalüüside uurimist.'
            : 'Ressursid on säästetud. Alusta laborianalüüside uurimist.');

        renderGameState();
        renderMission();

    } catch (error) {
        setMissionFeedback(error.message, 'error');
    }
}

function controlSelectedStation() {
    if (!selectedStation) {
        return;
    }

    try {
        const correct = missions.controlStation(selectedStation);

        setMissionFeedback(correct
            ? 'Puhasti kontroll õnnestus. Ettevõtete register on nüüd kättesaadav.'
            : 'Kontroll ei tuvastanud reostuse jõkke sattumise kohta. Uuri seiretulemusi edasi.', correct ? 'success' : 'warning');

        selectedStation = null;

        renderTableList();
        renderGameState();
        renderMission();

    } catch (error) {
        setMissionFeedback(error.message, 'error');
    }
}

function collectSample(branchId) {
    try {
        missions.collectSewerSample(branchId);

        setMissionFeedback(`Proov ${branchId} on lisatud andmebaasi. Uuri laboritulemusi.`);

        renderGameState();
        renderMission();

    } catch (error) {
        setMissionFeedback(error.message, 'error');
    }
}

function inspectCompany() {
  try {
    missions.inspectCompany();

    renderTableList();
    renderGameState();
    renderMission();

    setMissionFeedback('Ettevõtte kontroll on lõpetatud. Uued dokumendid on kättesaadavad.');
  } catch (error) {
    setMissionFeedback(error.message, 'error');
  }
}

function selectCompany(companyId) {
    try {
        const correct = missions.chooseCompany(companyId);

        setMissionFeedback(correct
            ? 'Valitud ettevõte vajab põhjalikumat kontrolli.'
            : 'See ettevõte ei vasta proovide tulemustele. Uuri kanalisatsiooniharude andmeid.', correct ? 'success' : 'warning');

        renderMission();

    } catch (error) {
        setMissionFeedback(error.message, 'error');
    }
}

function executeResponsePlan() {
    try {
        missions.executeResponsePlan();
        renderGameState();
        renderTableList();
        renderMission();
        setMissionFeedback('Reostusallikas on peatatud. Järelkontrolli tulemused on kättesaadavad.');
    } catch (error) {
        setMissionFeedback(error.message, 'error');
    }
}

function handleMissionResult(queryResults) {
    const phase = missions.getState().phase;

    if (!queryPhases.includes(phase)) {
        return;
    }

    const solved = missions.submitResult(queryResults);

    if (!solved) {
        setMissionFeedback('Tulemus ei vasta veel uurimisülesandele. Proovi uuesti.', 'warning');

        return;
    }

   const messages = {
  investigation: 'Kahjustatud seirejaamad on tuvastatud!',
  'lab-analysis': 'Peamine kahtlustatav saasteaine on tuvastatud!',
  'station-analysis': 'Seirejaamad on tuvastatud. Vali kontrollikoht.',
  'company-analysis': 'Kahtlusalused on tuvastatud. Telli veeproovid.',
  'sewer-sampling': 'Reostunud kanalisatsiooniharu on tuvastatud.',
  'inspection-analysis': 'Hoolduslogide vastuolu on tuvastatud. Tõendid E03 ja E04 on avastatud.',
  'plan-cost': 'Esialgse plaani maksumus on tuvastatud. Eemalda mittesihitud tegevus A90.',
  'plan-final-cost': 'Parandatud plaani maksumus on tuvastatud.'
};

    setMissionFeedback(messages[phase]);

    renderMission();
}

function openReport() {
    try {
        missions.openReport();
        renderMission();
    } catch (error) {
        setMissionFeedback(error.message, 'error');
    }
}

async function start() {
    renderGameState();
    renderMission();

    try {
        const { createSqlEditor } = await import('./sql-editor.js');
        queryEditor = createSqlEditor(document.querySelector('#query-editor'), {
            onRun: () => {
                if (!runButton.disabled) queryForm.requestSubmit();
            }
        });
        database = await createDatabase();

        missions.setDatabase(database);
        renderTableList();

        status.textContent = 'Andmebaas on valmis.';
        introStatus.textContent = '';

        runButton.disabled = false;
        startButton.disabled = false;
        resetButton.disabled = false;

        startButton.addEventListener('click', () => {
            missions.startInvestigation();

            queryEditor.setValue('');
            renderMission();

            queryEditor.focus();
        });

        resetButton.addEventListener('click', () => {
            if (!window.confirm('Kas soovid mängu algseisu taastada?')) {
                return;
            }

            missions.reset();
            coverage.reset();

            selectedStation = null;
            queryEditor.setValue('');
            results.replaceChildren();

            setMissionFeedback('');
            status.classList.remove('error');
            status.textContent = 'Andmebaas on valmis.';

            renderTableList();
            renderGameState();
            renderMission();
        });

        openReportButton.addEventListener('click', openReport);
        document.getElementById('open-final-report').addEventListener('click', openReport);
        document.getElementById('restart-after-report').addEventListener('click', () => resetButton.click());
        cancelReportButton.addEventListener('click', () => {
            try {
                missions.cancelReport();
                renderMission();
                queryEditor.focus();
            } catch (error) {
                reportError.textContent = error.message;
            }
        });
        reportForm.addEventListener('submit', event => {
            event.preventDefault();
            try {
                const report = Object.fromEntries(
                    Object.entries(reportFields).map(([key, element]) => [key, element.value])
                );
                report.evidenceIds = [...reportEvidenceOptions.querySelectorAll('input:checked')]
                    .map(input => input.value);
                missions.submitReport(report);
                renderGameState();
                renderMission();
            } catch (error) {
                reportError.textContent = error.message;
            }
        });

        inspectButton.addEventListener('click', inspectCompany);
        executePlanButton.addEventListener('click', executeResponsePlan);
        document.querySelector('#order-protection')
            .addEventListener('click', () => chooseProtection(true));

        document.querySelector('#skip-protection')
            .addEventListener('click', () => chooseProtection(false));

        confirmStation.addEventListener(
            'click',
            controlSelectedStation
        );

        sampleN01.addEventListener(
            'click',
            () => collectSample('N01')
        );

        sampleN02.addEventListener(
            'click',
            () => collectSample('N02')
        );

        document.querySelector('#suspect-c01')
            .addEventListener('click', () => selectCompany('C01'));

        document.querySelector('#suspect-c02')
            .addEventListener('click', () => selectCompany('C02'));

        queryForm.addEventListener('submit', (event) => {
            event.preventDefault();

            if (['intro', 'report', 'ended'].includes(missions.getState().phase)) {
                return;
            }

            results.replaceChildren();

            const sql = queryEditor.getValue().trim();

            if (!sql) {
                status.classList.remove('error');
                status.textContent = 'Sisesta SQL-päring.';
                return;
            }

            try {
                let queryResults;

try {
  queryResults = database.executeQuery(sql);

} catch (readError) {
    const phase = missions.getState().phase;

    if (phase === 'evidence-registration') {
        const result = missions.registerEvidence(sql);
        coverage.record(sql, 'INSERT');
        status.textContent = `Registreeritud uusi tõendeid: ${result.added}.`;
        setMissionFeedback(`Uurimistoimikus on ${result.registered}/${result.available} tõendit.`);
    } else if (['plan-insert', 'plan-delete', 'plan-ready'].includes(phase)) {
        const result = missions.changeResponsePlan(sql);
        coverage.record(sql, {
            'plan-insert': 'INSERT', 'plan-delete': 'DELETE', 'plan-ready': 'UPDATE'
        }[phase]);
        if (result.approved) {
            status.textContent = `Kinnitatud tegevusi: ${result.approved}.`;
            setMissionFeedback(missions.getState().phase === 'plan-execute'
                ? 'Mõlemad tegevused on kinnitatud. Plaani saab käivitada.'
                : 'Kinnita ka ülejäänud mustandtegevus.');
        } else {
            status.textContent = result.added
                ? `Plaani lisatud tegevusi: ${result.added}.`
                : `Plaanist eemaldatud tegevusi: ${result.removed}.`;
            setMissionFeedback(result.added
                ? 'Tegevusplaan on uuendatud.'
                : 'Ebasobiv tegevus on plaanist eemaldatud.');
        }
    } else {
        throw readError;
    }

    status.classList.remove('error');
    renderGameState();
    renderMission();
    renderTableList();

    return;
}

                coverage.record(sql);
                renderCoverage();
                renderResults(queryResults);

                status.classList.remove('error');

                status.textContent = queryResults.length
                    ? 'Päring õnnestus.'
                    : 'Päring ei tagastanud ridu.';

                handleMissionResult(queryResults);
                renderTableList();

            } catch (error) {
                status.classList.add('error');
                status.textContent = error.message;

                if (queryPhases.includes(missions.getState().phase)) {
                    setMissionFeedback('Paranda SQL-päring ja proovi uuesti.', 'error');
                }
            }
        });

    } catch (error) {
        introStatus.textContent = error.message;
        introStatus.classList.add('error');
    }
}

start();