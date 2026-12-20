import './style.css';
import { createDatabase } from './db.js';
import { GameEngine } from './game-engine.js';
import { MissionEngine } from './missions.js';
import { createStationMap } from './map.js';

const tableList = document.querySelector('#table-list');
const queryInput = document.querySelector('#query');
const queryForm = document.querySelector('#query-form');
const runButton = document.querySelector('#run-query');
const results = document.querySelector('#results');
const status = document.querySelector('#status');

const resetButton = document.querySelector('#reset-game');
const startButton = document.querySelector('#start-investigation');

const introPanel = document.querySelector('#intro-panel');
const introStatus = document.querySelector('#intro-status');
const workspace = document.querySelector('#workspace');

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

function renderTableList() {
    tableList.replaceChildren();

    for (const table of database.tables) {
        const item = document.createElement('li');
        item.textContent = table;
        tableList.appendChild(item);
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

    introPanel.hidden = state.phase !== 'intro';
    workspace.hidden = state.phase === 'intro';
    missionPanel.hidden = state.phase === 'intro';

if (chapterFive) {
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

        missionFeedback.textContent = choice
            ? 'Kaitsetegevus on tellitud. Alusta laborianalüüside uurimist.'
            : 'Ressursid on säästetud. Alusta laborianalüüside uurimist.';

        renderGameState();
        renderMission();

    } catch (error) {
        missionFeedback.textContent = error.message;
    }
}

function controlSelectedStation() {
    if (!selectedStation) {
        return;
    }

    try {
        const correct = missions.controlStation(selectedStation);

        missionFeedback.textContent = correct
            ? 'Puhasti kontroll õnnestus. Ettevõtete register on nüüd kättesaadav.'
            : 'Kontroll ei tuvastanud reostuse jõkke sattumise kohta. Uuri seiretulemusi edasi.';

        selectedStation = null;

        renderTableList();
        renderGameState();
        renderMission();

    } catch (error) {
        missionFeedback.textContent = error.message;
    }
}

function collectSample(branchId) {
    try {
        missions.collectSewerSample(branchId);

        missionFeedback.textContent =
            `Proov ${branchId} on lisatud andmebaasi. Uuri laboritulemusi.`;

        renderGameState();
        renderMission();

    } catch (error) {
        missionFeedback.textContent = error.message;
    }
}

function inspectCompany() {
  try {
    missions.inspectCompany();

    renderTableList();
    renderGameState();
    renderMission();

    missionFeedback.textContent =
      'Ettevõtte kontroll on lõpetatud. Uued dokumendid on kättesaadavad.';
  } catch (error) {
    missionFeedback.textContent = error.message;
  }
}

function selectCompany(companyId) {
    try {
        const correct = missions.chooseCompany(companyId);

        missionFeedback.textContent = correct
            ? 'Valitud ettevõte vajab põhjalikumat kontrolli.'
            : 'See ettevõte ei vasta proovide tulemustele. Uuri kanalisatsiooniharude andmeid.';

        renderMission();

    } catch (error) {
        missionFeedback.textContent = error.message;
    }
}

function executeResponsePlan() {
    try {
        missions.executeResponsePlan();
        renderGameState();
        renderTableList();
        renderMission();
        missionFeedback.textContent =
            'Reostusallikas on peatatud. Järelkontrolli tulemused on kättesaadavad.';
    } catch (error) {
        missionFeedback.textContent = error.message;
    }
}

function handleMissionResult(queryResults) {
    const phase = missions.getState().phase;

    if (!queryPhases.includes(phase)) {
        return;
    }

    const solved = missions.submitResult(queryResults);

    if (!solved) {
        missionFeedback.textContent =
            'Tulemus ei vasta veel uurimisülesandele. Proovi uuesti.';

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

    missionFeedback.textContent = messages[phase];

    renderMission();
}

async function start() {
    renderGameState();
    renderMission();

    try {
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

            queryInput.value = '';
            renderMission();

            queryInput.focus();
        });

        resetButton.addEventListener('click', () => {
            if (!window.confirm('Kas soovid mängu algseisu taastada?')) {
                return;
            }

            missions.reset();

            selectedStation = null;
            queryInput.value = '';
            results.replaceChildren();

            missionFeedback.textContent = '';
            status.classList.remove('error');
            status.textContent = 'Andmebaas on valmis.';

            renderTableList();
            renderGameState();
            renderMission();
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

            results.replaceChildren();

            const sql = queryInput.value.trim();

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
        status.textContent = `Registreeritud uusi tõendeid: ${result.added}.`;
        missionFeedback.textContent =
            `Uurimistoimikus on ${result.registered}/${result.available} tõendit.`;
    } else if (['plan-insert', 'plan-delete', 'plan-ready'].includes(phase)) {
        const result = missions.changeResponsePlan(sql);
        if (result.approved) {
            status.textContent = `Kinnitatud tegevusi: ${result.approved}.`;
            missionFeedback.textContent = missions.getState().phase === 'plan-execute'
                ? 'Mõlemad tegevused on kinnitatud. Plaani saab käivitada.'
                : 'Kinnita ka ülejäänud mustandtegevus.';
        } else {
            status.textContent = result.added
                ? `Plaani lisatud tegevusi: ${result.added}.`
                : `Plaanist eemaldatud tegevusi: ${result.removed}.`;
            missionFeedback.textContent = result.added
                ? 'Tegevusplaan on uuendatud.'
                : 'Ebasobiv tegevus on plaanist eemaldatud.';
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
                    missionFeedback.textContent =
                        'Paranda SQL-päring ja proovi uuesti.';
                }
            }
        });

    } catch (error) {
        introStatus.textContent = error.message;
        introStatus.classList.add('error');
    }
}

start();