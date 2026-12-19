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
const missionCompleted = document.querySelector('#mission-completed');

const mapPanel = document.querySelector('#map-panel');
const mapControls = document.querySelector('#map-controls');
const confirmStation = document.querySelector('#confirm-station');
const selectedStationText = document.querySelector('#selected-station');

const game = new GameEngine();
const missions = new MissionEngine(game);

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
    'station-analysis'
];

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

function renderMission() {
    const state = missions.getState();

    const chapterTwo = [
        'lab-analysis',
        'station-analysis',
        'station-control',
        'completed'
    ].includes(state.phase);

    introPanel.hidden = state.phase !== 'intro';
    workspace.hidden = state.phase === 'intro';
    missionPanel.hidden = state.phase === 'intro';

    missionHeading.textContent = chapterTwo
        ? 'Peatükk 2 – Laborianalüüsid'
        : 'Peatükk 1 – Esimesed ohumärgid';

    missionTask.hidden = state.phase !== 'investigation';
    decisionPanel.hidden = state.phase !== 'decision';
    labTask.hidden = state.phase !== 'lab-analysis';
    stationTask.hidden = state.phase !== 'station-analysis';

    mapPanel.hidden = !chapterTwo;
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

    if (state.phase === 'completed') {
        missionCompleted.textContent =
            'Reostuse jõkke sattumise koht on tuvastatud. ' +
            'Järgmisena tuleb uurida reostuse tegelikku päritolu.';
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
            ? 'Kontroll kinnitas reostuse jõudmise jõkke puhasti väljalasust.'
            : 'Kontroll ei tuvastanud reostuse jõkke sattumise kohta. Uuri voolusuunda ja seiretulemusi edasi.';

        selectedStation = null;

        renderGameState();
        renderMission();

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
        'station-analysis': 'Seirejaamad on tuvastatud. Vali kaardilt kontrollikoht.'
    };

    missionFeedback.textContent = messages[phase];

    renderMission();
}

async function start() {
    renderGameState();
    renderMission();

    try {
        const database = await createDatabase();

        for (const table of database.tables) {
            const item = document.createElement('li');
            item.textContent = table;
            tableList.appendChild(item);
        }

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

            renderGameState();
            renderMission();
        });

        document.querySelector('#order-protection')
            .addEventListener('click', () => chooseProtection(true));

        document.querySelector('#skip-protection')
            .addEventListener('click', () => chooseProtection(false));

        confirmStation.addEventListener(
            'click',
            controlSelectedStation
        );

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
                const queryResults = database.executeQuery(sql);

                renderResults(queryResults);

                status.classList.remove('error');

                status.textContent = queryResults.length
                    ? 'Päring õnnestus.'
                    : 'Päring ei tagastanud ridu.';

                handleMissionResult(queryResults);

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