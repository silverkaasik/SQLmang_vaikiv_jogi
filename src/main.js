import './style.css';
import { createDatabase } from './db.js';

const tableList = document.querySelector('#table-list');
const queryInput = document.querySelector('#query');
const queryForm = document.querySelector('#query-form');
const runButton = document.querySelector('#run-query');
const results = document.querySelector('#results');
const status = document.querySelector('#status');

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
                td.textContent = value === null ? 'NULL' : String(value);
            }
        }

        results.appendChild(table);
    }
}

async function start() {
    try {
        const database = await createDatabase();

        for (const table of database.tables) {
            const item = document.createElement('li');
            item.textContent = table;
            tableList.appendChild(item);
        }

        status.textContent = 'Andmebaas on valmis.';
        runButton.disabled = false;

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

            } catch (error) {
                status.classList.add('error');
                status.textContent = error.message;
            }
        });

    } catch (error) {
        status.classList.add('error');
        status.textContent = error.message;
    }
}

start();