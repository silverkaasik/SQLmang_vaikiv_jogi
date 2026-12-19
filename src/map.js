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

    container.appendChild(map);

    return {
        render(state, selectedStation) {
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