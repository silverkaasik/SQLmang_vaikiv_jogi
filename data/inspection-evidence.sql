INSERT INTO available_evidence
    (id, description, source)
VALUES
    (
        'E03',
        'Sõltumatu seire kinnitab NordMetali tootmisseadme riket.',
        'H-103'
    ),
    (
        'E04',
        'Ettevõtte ametlik hoolduslogi on vastuolus
        sõltumatu automaatseire andmetega.',
        'H-102 ja H-103'
    );
    CREATE TABLE case_evidence (
    evidence_id TEXT NOT NULL PRIMARY KEY,
    FOREIGN KEY (evidence_id)
        REFERENCES available_evidence(id)
);