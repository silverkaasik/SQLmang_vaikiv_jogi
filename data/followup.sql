-- Fiktiivsed järelkontrolli näidud pärast reostusallika peatamist.
CREATE TABLE followup_samples (
    id INTEGER PRIMARY KEY,
    station_id TEXT NOT NULL REFERENCES stations(id),
    substance_code TEXT NOT NULL REFERENCES substances(code),
    warning_ratio REAL NOT NULL CHECK (warning_ratio >= 0),
    UNIQUE (station_id, substance_code)
);

INSERT INTO followup_samples (station_id, substance_code, warning_ratio)
VALUES
    ('S03', 'CU', 0.8),
    ('S04', 'CU', 0.9),
    ('S05', 'CU', 0.7);
