const stations = [
    { id: 'S01', name: 'Lähteala', x: 11, y: 48 },
    { id: 'S02', name: 'Ülesvoolu sild', x: 27, y: 48 },
    { id: 'S03', name: 'Puhasti väljalask', x: 43, y: 21 },
    { id: 'S04', name: 'Linnalõik', x: 56, y: 48 },
    { id: 'S05', name: 'Märgala', x: 73, y: 48 },
    { id: 'S06', name: 'Järve sissevool', x: 89, y: 48 }
];

export function createStationMap(container, onSelect) {
    const map = document.createElement('div');
    map.className = 'station-map-inner';

    map.innerHTML = `
        <svg viewBox="0 0 760 260"
             preserveAspectRatio="none"
             aria-hidden="true">

            <ellipse cx="750" cy="125" rx="72" ry="85"
                     fill="#387a9b" />

            <path d="M 0 125 Q 160 110 210 125
                     T 425 125 T 565 125 T 680 125"
                  fill="none"
                  stroke="#387a9b"
                  stroke-width="36"
                  stroke-linecap="round" />

            <path d="M 327 55 L 350 125"
                  fill="none"
                  stroke="#387a9b"
                  stroke-width="20" />

            <text x="35" y="220" fill="#b6cccc" font-size="16">
                Kivijõgi – voolusuund →
            </text>
        </svg>
    `;

    const buttons = new Map();

    for (const station of stations) {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'station-marker';

        button.style.setProperty('--x', station.x + '%');
        button.style.setProperty('--y', station.y + '%');

        const id = document.createElement('strong');
        id.textContent = station.id;

        const name = document.createElement('span');
        name.textContent = station.name;

        button.append(id, name);

        button.addEventListener('click', () => {
            onSelect(station.id);
        });

        buttons.set(station.id, button);
        map.appendChild(button);
    }

    const companyNetwork = document.createElement('div');

companyNetwork.className = 'company-network';
companyNetwork.hidden = true;

companyNetwork.innerHTML = `
    <div class="network-connected">
        <h4>Ühiskanalisatsioon</h4>

        <div class="network-branches">
            <div class="company-card">
                <strong>C02</strong>
                <span>Kivijõe Keemiatööstus</span>
                <div class="pipe-label" data-branch="N01">
                    N01 ↓
                </div>
            </div>

            <div class="company-card">
                <strong>C01</strong>
                <span>NordMetal</span>
                <div class="pipe-label" data-branch="N02">
                    N02 ↓
                </div>
            </div>
        </div>

        <div class="treatment-plant">
            <strong>C06 – Kivijõe Vesi</strong>
            <p>Reoveepuhasti</p>
            <span>↓ S03 – väljalask jõkke</span>
        </div>
    </div>

    <div class="network-independent">
        <h4>Muud piirkonna ettevõtted</h4>

        <div class="company-card">
            <strong>C03</strong>
            <span>Roheoru Paberivabrik</span>
        </div>

        <div class="company-card">
            <strong>C04</strong>
            <span>Põhjala Farm</span>
        </div>

        <div class="company-card">
            <strong>C05</strong>
            <span>AgroPlus</span>
        </div>
    </div>
`;

container.append(companyNetwork, map);

    return {
        render(state, selectedStation) {
            companyNetwork.hidden = !state.dischargeStation;

for (const label of companyNetwork.querySelectorAll('[data-branch]')) {
    label.classList.toggle(
        'is-sampled',
        state.sampledBranches.includes(label.dataset.branch)
    );
}
            for (const [id, button] of buttons) {
                const checked = state.checkedStations.includes(id);

                button.classList.toggle(
                    'is-priority',
                    state.priorityStations.includes(id)
                );

                button.classList.toggle(
                    'is-selected',
                    selectedStation === id
                );

                button.classList.toggle('is-checked', checked);

                button.disabled =
                    state.phase !== 'station-control' || checked;

                button.setAttribute(
                    'aria-pressed',
                    String(selectedStation === id)
                );
            }
        }
    };
}