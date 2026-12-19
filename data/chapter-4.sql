CREATE TABLE inspection_logs (
    id INTEGER PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id),
    log_code TEXT NOT NULL,
    event_time TEXT NOT NULL,
    description TEXT NOT NULL,
    UNIQUE (company_id, log_code)
);

CREATE TABLE available_evidence (
    id TEXT NOT NULL PRIMARY KEY,
    description TEXT NOT NULL,
    source TEXT NOT NULL
);

INSERT INTO inspection_logs
    (company_id, log_code, event_time, description)
VALUES
    (
        'C01',
        'H-101',
        '2027-06-17 11:00',
        'Tootmisseadme hooldus on planeeritud järgmisesse nädalasse.'
    ),
    (
        'C01',
        'H-102',
        '2027-06-18 04:00',
        'Ametlikus hoolduslogis on märgitud, et seadmete rikkeid ei esinenud.'
    ),
    (
        'C01',
        'H-103',
        '2027-06-18 05:20',
        'Sõltumatu automaatseire logi kinnitab öist seadmeriket
        ning tööstusreovee näitajate olulist kõrvalekallet.'
    ),
    (
        'C01',
        'P-001',
        '2027-06-18 01:00',
        'Tootmismaht vastas planeeritud töömahule.'
    );

-- Reoveepuhasti kontrolli käigus saadud tõend
INSERT INTO available_evidence
    (id, description, source)
VALUES
    (
        'E01',
        'Puhasti väljalaskes tuvastatud vase kõrvalekalle.',
        'Seirejaam S03'
    );

-- Tõend lisatakse ainult siis, kui vastav proov telliti
INSERT INTO available_evidence
    (id, description, source)
SELECT
    'E02A',
    'Kanalisatsiooniharu N01 võrdlusproov ei näidanud vase kõrvalekallet.',
    'Laboriproov N01'
WHERE EXISTS (
    SELECT 1
    FROM sewer_samples
    WHERE branch_id = 'N01'
    AND substance_code = 'CU'
);

INSERT INTO available_evidence
    (id, description, source)
SELECT
    'E02B',
    'Kanalisatsiooniharu N02 proov kinnitas vase kõrvalekallet.',
    'Laboriproov N02'
WHERE EXISTS (
    SELECT 1
    FROM sewer_samples
    WHERE branch_id = 'N02'
    AND substance_code = 'CU'
);