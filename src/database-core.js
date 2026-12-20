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

executeEvidenceInsert(sql) {
  if (!inspectionEvidenceRegistered) {
    throw new Error('Tõendite registreerimine ei ole veel avatud.');
  }

  const available = db.exec(`
    SELECT id, description, source
    FROM available_evidence
    ORDER BY id;
  `)[0]?.values ?? [];

  const before = (
    db.exec(`
      SELECT evidence_id
      FROM case_evidence
      ORDER BY evidence_id;
    `)[0]?.values ?? []
  ).map(row => row[0]);

  const sandbox = new SQL.Database();

  try {
    sandbox.exec(`
      PRAGMA foreign_keys = ON;

      CREATE TABLE available_evidence (
        id TEXT NOT NULL PRIMARY KEY,
        description TEXT NOT NULL,
        source TEXT NOT NULL
      );

      CREATE TABLE case_evidence (
        evidence_id TEXT NOT NULL PRIMARY KEY,
        FOREIGN KEY (evidence_id)
          REFERENCES available_evidence(id)
      );
    `);

    for (const row of available) {
      sandbox.run(
        'INSERT INTO available_evidence VALUES (?, ?, ?)',
        row
      );
    }

    for (const id of before) {
      sandbox.run(
        'INSERT INTO case_evidence VALUES (?)',
        [id]
      );
    }

    const readSchema = () => JSON.stringify(
      sandbox.exec(`
        SELECT type, name, tbl_name, sql
        FROM main.sqlite_master
        ORDER BY type, name;
      `)
    );

    const originalSchema = readSchema();

    sandbox.exec(sql);

    if (readSchema() !== originalSchema) {
      throw new Error('Andmebaasi struktuuri muutmine ei ole lubatud.');
    }

    const availableAfter = sandbox.exec(`
      SELECT id, description, source
      FROM main.available_evidence
      ORDER BY id;
    `)[0]?.values ?? [];

    if (JSON.stringify(availableAfter) !== JSON.stringify(available)) {
      throw new Error('Avastatud tõendite muutmine ei ole lubatud.');
    }

    const after = (
      sandbox.exec(`
        SELECT evidence_id
        FROM main.case_evidence
        ORDER BY evidence_id;
      `)[0]?.values ?? []
    ).map(row => row[0]);

    const allowedIds = new Set(
      available.map(row => row[0])
    );

    if (after.some(id => !allowedIds.has(id))) {
      throw new Error('Registreerida saab ainult avastatud tõendeid.');
    }

    if (before.some(id => !after.includes(id))) {
      throw new Error('Registreeritud tõendeid ei tohi eemaldada.');
    }

    const additions = after.filter(
      id => !before.includes(id)
    );

    if (additions.length === 0) {
      throw new Error('Uusi tõendeid ei registreeritud.');
    }

    transaction(() => {
      for (const id of additions) {
        db.run(
          'INSERT INTO case_evidence (evidence_id) VALUES (?)',
          [id]
        );
      }
    });

    return {
      added: additions.length,
      registered: after.length,
      available: available.length
    };

  } finally {
    sandbox.close();
  }
},

        reset,

        close() {
            db.close();
        }
    };
}