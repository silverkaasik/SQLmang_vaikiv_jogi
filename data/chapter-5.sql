-- Reageerimisplaani fiktiivsed tegevused
CREATE TABLE action_catalog (
    id TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL,
    cost INTEGER NOT NULL CHECK (cost >= 0),
    duration_hours INTEGER NOT NULL CHECK (duration_hours > 0)
);

INSERT INTO action_catalog (id, name, cost, duration_hours)
VALUES
    ('A02', 'Reostusallika peatamine', 3000, 2),
    ('A03', 'Järelkontroll', 600, 1),
    ('A90', 'Üldine järve taastamine', 7000, 5);

CREATE TABLE response_plan (
    action_id TEXT NOT NULL PRIMARY KEY REFERENCES action_catalog(id),
    company_id TEXT REFERENCES companies(id),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'approved', 'completed'))
);

-- Kriisimeeskonna esialgne tegevusettepanek.
INSERT INTO response_plan (action_id, company_id)
VALUES ('A90', NULL);
