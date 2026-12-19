import './style.css';
import { createDatabase } from './db.js';
import { GameEngine } from './game-engine.js';
import { MissionEngine } from './missions.js';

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
const missionTask = document.querySelector('#mission-task');
const missionFeedback = document.querySelector('#mission-feedback');
const decisionPanel = document.querySelector('#decision-panel');
const missionCompleted = document.querySelector('#mission-completed');

const game = new GameEngine();
const missions = new MissionEngine(game);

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

    introPanel.hidden = state.phase !== 'intro';
    workspace.hidden = state.phase === 'intro';
    missionPanel.hidden = state.phase === 'intro';

    missionTask.hidden = state.phase !== 'investigation';
    decisionPanel.hidden = state.phase !== 'decision';
    missionCompleted.hidden = state.phase !== 'completed';

    if (state.phase === 'completed') {
        missionCompleted.textContent = state.protectionOrdered
            ? 'Kaitsetegevus on tellitud. Esimene uurimisetapp lõpetatud.'
            : 'Ressursid on säästetud. Esimene uurimisetapp lõpetatud.';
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

        missionFeedback.textContent = '';

        renderGameState();
        renderMission();

    } catch (error) {
        missionFeedback.textContent = error.message;
    }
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

        queryForm.addEventListener('submit', (event) => {
            event.preventDefault();

            results.replaceChildren();

            const sql = queryInput.value.trim();

            if (!sql) {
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

                if (missions.getState().phase === 'investigation') {
                    const solved = missions.submitResult(queryResults);

                    missionFeedback.textContent = solved
                        ? 'Kahjustatud seirejaamad on tuvastatud!'
                        : 'Tulemus ei vasta veel uurimisülesandele. Proovi uuesti.';

                    renderMission();
                }

            } catch (error) {
                status.classList.add('error');
                status.textContent = error.message;

                if (missions.getState().phase === 'investigation') {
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