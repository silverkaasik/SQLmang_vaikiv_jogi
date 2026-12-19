const SEWER_SAMPLE_RESULTS = new Map([
    ['N01', 0.6],
    ['N02', 8.5]
]);

export function createDatabaseStore(SQL, {
    schema,
    seed,
    chapter3,
    chapter4,
    inspectionEvidence
}) {
    
    let db;
    let chapter3Open = false;
    let chapter4Open = false;
let inspectionEvidenceRegistered = false;

    function reset() {
        const nextDb = new SQL.Database();

        try {
            nextDb.exec(schema);
            nextDb.exec(seed);

        } catch (error) {
            nextDb.close();
            throw error;
        }

        if (db) {
            db.close();
        }

        db = nextDb;
        chapter3Open = false;
        chapter4Open = false;
inspectionEvidenceRegistered = false;
    }

    function transaction(operation) {
        db.run('PRAGMA foreign_keys = ON');
        db.run('BEGIN');

        try {
            operation();
            db.run('COMMIT');

        } catch (error) {
            db.run('ROLLBACK');
            throw error;
        }
    }

    reset();

    return {
        get tables() {
            const result = db.exec(`
                SELECT name
                FROM sqlite_master
                WHERE type = 'table'
                AND name NOT LIKE 'sqlite_%'
                ORDER BY name
            `);

            return result[0]?.values.flat() ?? [];
        },

        executeQuery(sql) {
            const queryDb = new SQL.Database(db.export());

            try {
                queryDb.run('PRAGMA foreign_keys = ON');
                queryDb.run('PRAGMA query_only = ON');

                return queryDb.exec(sql);

            } finally {
                queryDb.close();
            }
        },

unlockChapter3(applyCost = () => {}) {
    if (chapter3Open) {
        return;
    }

    transaction(() => {
        db.exec(chapter3);
        applyCost();
    });

    chapter3Open = true;
},

        collectSewerSample(branchId, applyCost) {
            if (!chapter3Open) {
                throw new Error('Kanalisatsiooniandmed ei ole veel kättesaadavad.');
            }

            if (!SEWER_SAMPLE_RESULTS.has(branchId)) {
                throw new Error('Tundmatu kanalisatsiooniharu.');
            }

            if (typeof applyCost !== 'function') {
                throw new Error('Tegevuse maksumus pole määratud.');
            }

            transaction(() => {
                db.run(`
                    INSERT INTO sewer_samples
                        (branch_id, substance_code, warning_ratio)
                    VALUES (?, ?, ?)
                `, [
                    branchId,
                    'CU',
                    SEWER_SAMPLE_RESULTS.get(branchId)
                ]);

                applyCost();
            });
        },

unlockChapter4(companyId, applyCost) {
    if (!chapter3Open) {
        throw new Error('Kolmas peatükk pole veel avatud.');
    }

    if (companyId !== 'C01') {
        throw new Error('Ettevõtte kontrolli andmed pole kättesaadavad.');
    }

    if (chapter4Open) {
        throw new Error('Ettevõte on juba kontrollitud.');
    }

    transaction(() => {
        db.exec(chapter4);
        applyCost();
    });

    chapter4Open = true;
},

registerInspectionEvidence() {
    if (!chapter4Open) {
        throw new Error('Ettevõtet ei ole veel kontrollitud.');
    }

    if (inspectionEvidenceRegistered) {
        return;
    }

    transaction(() => {
        db.exec(inspectionEvidence);
    });

    inspectionEvidenceRegistered = true;
},

        reset,

        close() {
            db.close();
        }
    };
}