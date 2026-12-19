PRAGMA foreign_keys = ON;

CREATE TABLE stations (
    id TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL,
    station_type TEXT NOT NULL,
    river_order INTEGER NOT NULL CHECK (river_order > 0)
);

CREATE TABLE reports (
    id INTEGER PRIMARY KEY,
    station_id TEXT NOT NULL REFERENCES stations(id),
    report_date TEXT NOT NULL,
    animal_group TEXT NOT NULL,
    description TEXT NOT NULL
);

CREATE TABLE substances (
    code TEXT NOT NULL PRIMARY KEY,
    name TEXT NOT NULL
);

CREATE TABLE river_samples (
    id INTEGER PRIMARY KEY,
    station_id TEXT NOT NULL REFERENCES stations(id),
    substance_code TEXT NOT NULL REFERENCES substances(code),
    sample_date TEXT NOT NULL,
    warning_ratio REAL NOT NULL CHECK (warning_ratio >= 0),
    UNIQUE (station_id, substance_code, sample_date)
);