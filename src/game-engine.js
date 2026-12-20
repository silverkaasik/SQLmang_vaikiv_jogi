const START_HOUR = 8;
const DEADLINE_HOURS = 12;

export class GameEngine {
    #state;
    #completedActions;

    constructor() {
        this.reset();
    }

    reset() {
        this.#state = {
            budget: 12000,
            elapsedHours: 0,
            risk: 20,
            sourceStopped: false,
            finished: false
        };

        this.#completedActions = new Set();

        return this.getState();
    }

    getState() {
        const hour = START_HOUR + this.#state.elapsedHours;

        return {
            ...this.#state,
            date: '18.06.2027',
            time: String(hour).padStart(2, '0') + '.00',
            hoursRemaining: DEADLINE_HOURS - this.#state.elapsedHours,
            completedActions: [...this.#completedActions]
        };
    }

    finish() {
        this.#state.finished = true;
        return this.getState();
    }

    applyActions(actions, onComplete = () => {}) {
        if (!Array.isArray(actions) || actions.length === 0 || typeof onComplete !== 'function') {
            throw new Error('Vigane tegevusplaan.');
        }

        // Kui mõni tegevus või andmebaasi salvestamine ebaõnnestub,
        // ei jää eelnevalt tehtud osaliste tegevuste mõju mängu alles.
        const before = { ...this.#state };
        const beforeCompleted = new Set(this.#completedActions);

        try {
            for (const action of actions) {
                this.applyAction(action);
            }
            onComplete();
            return this.getState();
        } catch (error) {
            this.#state = before;
            this.#completedActions = beforeCompleted;
            throw error;
        }
    }

    applyAction(action) {
        const {
            id,
            cost,
            durationHours,
            riskReduction = 0,
            stopsSource = false
        } = action;

        if (
            typeof id !== 'string' || !id.trim() ||
            !Number.isSafeInteger(cost) || cost < 0 ||
            !Number.isSafeInteger(durationHours) || durationHours < 1 ||
            !Number.isSafeInteger(riskReduction) ||
            riskReduction < 0 || riskReduction > 100 ||
            typeof stopsSource !== 'boolean'
        ) {
            throw new Error('Vigased tegevuse andmed.');
        }

        if (this.#state.finished) {
            throw new Error('Mänguaeg on lõppenud.');
        }

        if (this.#completedActions.has(id)) {
            throw new Error('Tegevus on juba tehtud.');
        }

        if (cost > this.#state.budget) {
            throw new Error('Eelarvest ei piisa.');
        }

        if (this.#state.elapsedHours + durationHours > DEADLINE_HOURS) {
            throw new Error('Tegevus ületab ajapiirangu.');
        }

        const riskIncrease = this.#state.sourceStopped
            ? 0
            : durationHours * 5;

        this.#state.budget -= cost;
        this.#state.elapsedHours += durationHours;

        this.#state.risk = Math.max(
            0,
            Math.min(100, this.#state.risk + riskIncrease) - riskReduction
        );

        if (stopsSource) {
            this.#state.sourceStopped = true;
        }

        this.#state.finished =
            this.#state.elapsedHours === DEADLINE_HOURS;

        this.#completedActions.add(id);

        return this.getState();
    }
}