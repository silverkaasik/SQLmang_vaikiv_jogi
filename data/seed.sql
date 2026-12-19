-- Fiktiivsed mänguandmed.
-- warning_ratio on mängu suhtarv,
-- mitte tegelik kontsentratsioon ega õiguslik piirväärtus.

INSERT INTO stations (id, name, station_type, river_order)
VALUES
    ('S01', 'Lähteala', 'river', 1),
    ('S02', 'Ülesvoolu sild', 'river', 2),
    ('S03', 'Puhasti väljalask', 'outlet', 3),
    ('S04', 'Linnalõik', 'river', 4),
    ('S05', 'Märgala', 'wetland', 5),
    ('S06', 'Kõrkjajärve sissevool', 'lake_inlet', 6);

INSERT INTO substances (code, name)
VALUES
    ('CU', 'Vask'),
    ('NUT', 'Toitainete koondnäitaja'),
    ('OTHER', 'Muude seirenäitajate koondnäitaja');

INSERT INTO reports (station_id, report_date, animal_group, description)
VALUES
    ('S04', '2027-06-18', 'fish', 'Kaldal märgati surnud kalu.'),
    ('S04', '2027-06-18', 'fish', 'Teine elanik teatas surnud kaladest.'),
    ('S05', '2027-06-18', 'fish', 'Märgala servas leiti surnud kalu.'),
    ('S05', '2027-06-18', 'waterbird', 'Märgala juures märgati haiget veelindu.'),
    ('S01', '2027-06-17', 'fish', 'Varasem kalavaatlus.'),
    ('S02', '2027-06-18', 'other', 'Kaldal märgati konni.');

INSERT INTO river_samples
    (station_id, substance_code, sample_date, warning_ratio)
VALUES
    ('S01', 'CU', '2027-06-18', 0.3),
    ('S01', 'NUT', '2027-06-18', 0.5),
    ('S01', 'OTHER', '2027-06-18', 0.2),
    ('S02', 'CU', '2027-06-18', 0.4),
    ('S02', 'NUT', '2027-06-18', 1.8),
    ('S02', 'OTHER', '2027-06-18', 0.3),
    ('S03', 'CU', '2027-06-18', 6.8),
    ('S03', 'NUT', '2027-06-18', 0.7),
    ('S03', 'OTHER', '2027-06-18', 0.5),
    ('S04', 'CU', '2027-06-18', 4.9),
    ('S04', 'NUT', '2027-06-18', 0.9),
    ('S04', 'OTHER', '2027-06-18', 0.4),
    ('S05', 'CU', '2027-06-18', 2.4),
    ('S05', 'NUT', '2027-06-18', 0.8),
    ('S05', 'OTHER', '2027-06-18', 0.3),
    ('S06', 'CU', '2027-06-18', 0.6),
    ('S06', 'NUT', '2027-06-18', 0.7),
    ('S06', 'OTHER', '2027-06-18', 0.2),
    ('S01', 'CU', '2027-06-17', 0.3),
    ('S02', 'CU', '2027-06-17', 0.4),
    ('S02', 'NUT', '2027-06-17', 1.6),
    ('S03', 'CU', '2027-06-17', 0.4),
    ('S04', 'CU', '2027-06-17', 0.3),
    ('S05', 'CU', '2027-06-17', 0.3),
    ('S06', 'CU', '2027-06-17', 0.4);