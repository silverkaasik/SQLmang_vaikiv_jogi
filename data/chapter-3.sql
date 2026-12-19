-- Kolmanda peatüki fiktiivsed ettevõtted ja uurimisandmed

CREATE TABLE companies (
    id TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL,
    sector TEXT NOT NULL,
    sewer_branch TEXT UNIQUE
);

CREATE TABLE company_substances (
    company_id TEXT NOT NULL REFERENCES companies(id),
    substance_code TEXT NOT NULL REFERENCES substances(code),
    PRIMARY KEY (company_id, substance_code)
);

CREATE TABLE sewer_samples (
    id INTEGER PRIMARY KEY,
    branch_id TEXT NOT NULL REFERENCES companies(sewer_branch),
    substance_code TEXT NOT NULL REFERENCES substances(code),
    warning_ratio REAL NOT NULL CHECK (warning_ratio >= 0),
    UNIQUE (branch_id, substance_code)
);

INSERT INTO companies
    (id, name, sector, sewer_branch)
VALUES
    ('C01', 'NordMetal', 'metal', 'N02'),
    ('C02', 'Kivijõe Keemiatööstus', 'chemical', 'N01'),
    ('C03', 'Roheoru Paberivabrik', 'paper', NULL),
    ('C04', 'Põhjala Farm', 'farm', NULL),
    ('C05', 'AgroPlus', 'agriculture', NULL),
    ('C06', 'Kivijõe Vesi', 'water_treatment', NULL);

INSERT INTO company_substances
    (company_id, substance_code)
VALUES
    ('C01', 'CU'),
    ('C02', 'CU'),
    ('C03', 'NUT'),
    ('C03', 'OTHER'),
    ('C04', 'NUT'),
    ('C05', 'OTHER');