const SEWER_SAMPLE_RESULTS = new Map([
    ['N01', 0.6],
    ['N02', 8.5]
]);

export function createDatabaseStore(SQL, {
    schema,
    seed,
    chapter3,
    chapter4,
    inspectionEvidence,
    responsePlan,
    followup
}) {
    
    let db;
    let chapter3Open = false;
    let chapter4Open = false;
let inspectionEvidenceRegistered = false;
    let responsePlanOpen = false;
    let responseCompleted = false;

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
        responsePlanOpen = false;
        responseCompleted = false;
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

        getSchema() {
            return this.tables.map(name => {
                // Nimed pärinevad SQLite'i enda skeemist, mitte mängija sisendist.
                const quoted = '"' + name.replaceAll('"', '""') + '"';
                const columns = db.exec(
                    'PRAGMA main.table_info(' + quoted + ');'
                )[0]?.values ?? [];
                const references = db.exec(
                    'PRAGMA main.foreign_key_list(' + quoted + ');'
                )[0]?.values ?? [];

                return {
                    name,
                    columns: columns.map(([, column, type, notNull, defaultValue, primaryKey]) => ({
                        name: column,
                        type,
                        notNull: Boolean(notNull),
                        defaultValue,
                        primaryKey: Boolean(primaryKey)
                    })),
                    foreignKeys: references.map(([, , targetTable, column, targetColumn]) => ({
                        column, targetTable, targetColumn
                    }))
                };
            });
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

        unlockResponsePlan() {
            if (!inspectionEvidenceRegistered) {
                throw new Error('Uurimistoimik ei ole veel avatud.');
            }
            if (responsePlanOpen) {
                return;
            }

            const remaining = db.exec(`
                SELECT COUNT(*) FROM available_evidence AS a
                WHERE NOT EXISTS (
                    SELECT 1 FROM case_evidence AS c
                    WHERE c.evidence_id = a.id
                );
            `)[0].values[0][0];

            if (remaining !== 0) {
                throw new Error('Registreeri esmalt kõik avastatud tõendid.');
            }

            transaction(() => db.exec(responsePlan));
            responsePlanOpen = true;
        },

        executePlanChange(sql, mode) {
            if (!responsePlanOpen) {
                throw new Error('Reageerimisplaan ei ole veel avatud.');
            }
            if (responseCompleted || !['insert', 'delete', 'approve'].includes(mode)) {
                throw new Error('Selles etapis ei saa plaani muuta.');
            }

            // Käivita mängija SQL tervikliku andmebaasi koopias.
            // Põhiandmebaasi jõuavad üksnes kontrollitud plaanirea muudatused.
            const sandbox = new SQL.Database(db.export());
            const readSchema = (connection) => JSON.stringify(
                connection.exec(`
                    SELECT type, name, tbl_name, sql
                    FROM main.sqlite_master
                    ORDER BY type, name;
                `)
            );
            const schemaBefore = readSchema(db);
            const protectedTables = db.exec(`
                SELECT name FROM main.sqlite_master
                WHERE type = 'table'
                  AND name NOT LIKE 'sqlite_%'
                  AND name <> 'response_plan'
                ORDER BY name;
            `)[0].values.flat();
            const tableSnapshot = (connection, table) => {
                const quoted = '"' + table.replaceAll('"', '""') + '"';
                const rows = connection.exec(
                    'SELECT * FROM main.' + quoted
                )[0]?.values ?? [];
                return JSON.stringify(rows.map(row => JSON.stringify(row)).sort());
            };
            const readPlan = (connection) => connection.exec(`
                SELECT action_id, company_id, status
                FROM main.response_plan ORDER BY action_id;
            `)[0]?.values ?? [];
            const before = readPlan(db);
            const sameRow = (a, b) => JSON.stringify(a) === JSON.stringify(b);

            try {
                sandbox.run('PRAGMA foreign_keys = ON');
                sandbox.exec(sql);

                if (readSchema(sandbox) !== schemaBefore ||
                    protectedTables.some(table =>
                        tableSnapshot(db, table) !== tableSnapshot(sandbox, table))) {
                    throw new Error('Kaitstud andmeid ega andmebaasi struktuuri ei tohi muuta.');
                }

                const after = readPlan(sandbox);
                const additions = after.filter(row => !before.some(old => sameRow(old, row)));
                const removals = before.filter(row => !after.some(next => sameRow(next, row)));

                if (mode === 'insert') {
                    if (removals.length || !additions.length ||
                        additions.some(([id, company, status]) =>
                            status !== 'draft' ||
                            !((id === 'A02' && company === 'C01') ||
                              (id === 'A03' && company === null)))) {
                        throw new Error('Lisa ainult A02 ettevõttele C01 ja A03 ilma ettevõtteta (mustandina).');
                    }
                    transaction(() => {
                        for (const row of additions) {
                            db.run(`
                                INSERT INTO response_plan (action_id, company_id, status)
                                VALUES (?, ?, ?)
                            `, row);
                        }
                    });
                } else if (mode === 'delete') {
                    if (additions.length || removals.length !== 1 ||
                        !sameRow(removals[0], ['A90', null, 'draft'])) {
                        throw new Error('Eemalda plaanist ainult ebasobiv mustand A90.');
                    }
                    transaction(() => db.run(`
                        DELETE FROM response_plan
                        WHERE action_id = 'A90' AND status = 'draft';
                    `));
                } else {
                    // UPDATE tohib muuta üksnes õigete olemasolevate
                    // mustandite oleku approved-väärtuseks.
                    if (!additions.length || additions.length !== removals.length ||
                        additions.some(([id, company, status]) =>
                            status !== 'approved' ||
                            !((id === 'A02' && company === 'C01') ||
                              (id === 'A03' && company === null)) ||
                            !removals.some(row => sameRow(row, [id, company, 'draft'])))) {
                        throw new Error('Kinnita ainult A02 ja A03 mustandid; muud andmed peavad jääma samaks.');
                    }
                    transaction(() => {
                        for (const [id] of additions) {
                            db.run(`
                                UPDATE response_plan SET status = 'approved'
                                WHERE action_id = ? AND status = 'draft';
                            `, [id]);
                        }
                    });
                }

                return {
                    added: mode === 'insert' ? additions.length : 0,
                    removed: mode === 'delete' ? removals.length : 0,
                    approved: mode === 'approve' ? additions.length : 0,
                    approvedIds: after.filter(row => row[2] === 'approved').map(row => row[0]),
                    actionIds: after.map(row => row[0])
                };
            } finally {
                sandbox.close();
            }
        },

        getApprovedResponsePlan() {
            if (!responsePlanOpen || responseCompleted) {
                throw new Error('Reageerimisplaan ei ole käivitatav.');
            }

            const rows = db.exec(`
                SELECT p.action_id, p.company_id, p.status, a.cost, a.duration_hours
                FROM response_plan AS p
                INNER JOIN action_catalog AS a ON p.action_id = a.id
                ORDER BY p.action_id;
            `)[0]?.values ?? [];

            if (rows.length !== 2 ||
                JSON.stringify(rows[0].slice(0, 3)) !== JSON.stringify(['A02', 'C01', 'approved']) ||
                JSON.stringify(rows[1].slice(0, 3)) !== JSON.stringify(['A03', null, 'approved'])) {
                throw new Error('Kinnitatud plaanis peavad olema A02 ettevõttele C01 ja A03.');
            }

            const evidence = new Set(db.exec(`
                SELECT evidence_id FROM case_evidence;
            `)[0]?.values.flat() ?? []);
            if (!['E01', 'E02B', 'E03', 'E04'].every(id => evidence.has(id))) {
                throw new Error('Reostusallika peatamiseks ei ole piisavalt tõendeid.');
            }

            return rows.map(([id, companyId, status, cost, durationHours]) => ({
                id, companyId, cost, durationHours,
                stopsSource: id === 'A02'
            }));
        },

        completeResponsePlan() {
            this.getApprovedResponsePlan();
            transaction(() => {
                db.run(`
                    UPDATE response_plan SET status = 'completed'
                    WHERE action_id IN ('A02', 'A03') AND status = 'approved';
                `);
                db.exec(followup);
            });
            responseCompleted = true;
        },

        reset,

        close() {
            db.close();
        }
    };
}