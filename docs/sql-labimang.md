# SQL-läbimängu juhend

**Hoiatus: see juhend sisaldab kogu mängu lahendust.** Proovi esmalt ise [mängu veebiversiooni](https://silverkaasik.github.io/SQLmang_vaikiv_jogi/).

Järgnev on üks kontrollitud täieliku edu teekond, mis sisaldab kõiki 18 kohustuslikku SQL-võtet. Kirjuta päringud ükshaaval mängu SQL-redaktorisse, mitte järjest ühe suure skriptina: vahepeal tuleb koguda andmeid, langetada otsuseid ning avada uusi tabeleid. Samaväärsed päringud on lubatud, kui nende tegelik tulemus või andmemuudatus vastab ülesandele.

## 1. Esimesed ohumärgid

**Päring 1 – unikaalsed leiukohad:** leia 18.06.2027 saabunud kalade ja veelindude teated.

```sql
SELECT DISTINCT station_id
FROM reports
WHERE report_date = '2027-06-18'
  AND (animal_group = 'fish' OR animal_group = 'waterbird');
```

Tulemus: jaamad S04 ja S05. Kasutatud võtted: SELECT, FROM, DISTINCT, WHERE, võrdlustehe, AND, OR.

Vajuta **Telli kaitsetegevus**. See kulutab mängus 1500 € ja 1 h.

## 2. Laborianalüüsid

**Päring 2 – kõrvalekallete kokkuvõte:** loenda igale ainele vastavad seirepunktid, mille hoiatussuhtarv on üle 1.

```sql
SELECT substance_code, COUNT(*) AS abnormal_count
FROM river_samples
WHERE sample_date = '2027-06-18'
  AND warning_ratio > 1
GROUP BY substance_code
ORDER BY abnormal_count DESC, substance_code;
```

Tulemus: CU – 3 kõrvalekallet; NUT – 1 kõrvalekalle. Kõige ulatuslikum kõrvalekalle on vase puhul (CU). Uued võtted: COUNT, GROUP BY ja ORDER BY. Võrdlus `> 1` eristab kõrvalekaldeid.

**Päring 3 – kolm suurema kõrvalekaldega seirejaama:** ühenda prooviandmed ja jaamade nimed.

```sql
SELECT s.id, s.name, r.warning_ratio
FROM river_samples AS r
INNER JOIN stations AS s ON r.station_id = s.id
WHERE r.sample_date = '2027-06-18'
  AND r.substance_code = 'CU'
ORDER BY r.warning_ratio DESC, s.id
LIMIT 3;
```

| Jaam | Nimi | Hoiatussuhtarv |
| --- | --- | ---: |
| S03 | Puhasti väljalask | 6.8 |
| S04 | Linnalõik | 4.9 |
| S05 | Märgala | 2.4 |

Uued võtted: INNER JOIN koos ON-tingimusega ja LIMIT.

Vali kaardil **S03** ning vajuta **Kontrolli seirejaama** (600 €, 1 h). Uurimine avab ettevõtete registri.

## 3. Reostusahela jälitamine

**Päring 4 – kahtlusalused ettevõtted:** leia vaske kasutavad ja ühiskanalisatsiooniga ühendatud metalli- või keemiatööstused.

```sql
SELECT DISTINCT c.id, c.name, c.sewer_branch
FROM companies AS c
INNER JOIN company_substances AS cs ON c.id = cs.company_id
WHERE c.sector IN ('metal', 'chemical')
  AND cs.substance_code = 'CU'
  AND c.sewer_branch IS NOT NULL;
```

Tulemus: C01 / NordMetal / N02 ning C02 / Kivijõe Keemiatööstus / N01. Uus võte: IN.

Telli **mõlemad veeproovid** N01 ja N02 (700 € ning 1 h kummagi kohta). Võrdlusproov on täieliku tõendikogumi jaoks vajalik.

**Päring 5 – reostunud kanalisatsiooniharu:**

```sql
SELECT branch_id, warning_ratio
FROM sewer_samples
WHERE substance_code = 'CU'
  AND warning_ratio > 1
ORDER BY warning_ratio DESC;
```

Tulemus: N02, 8.5. Vali **NordMetal** ning **Telli ettevõtte kontroll** (1000 €, 2 h).

## 4. Vastuolulised dokumendid

**Päring 6 – hoolduslogid:**

```sql
SELECT log_code, event_time, description
FROM inspection_logs
WHERE company_id = 'C01'
  AND log_code LIKE 'H-%'
ORDER BY event_time, log_code;
```

Tulemus: H-101, H-102, H-103 kronoloogilises järjekorras. H-102 ja H-103 näitavad vastuolu ettevõtte ametliku hoolduslogi ning sõltumatu automaatseire vahel. Uus võte: LIKE.

**Käsk 7 – tõendite registreerimine:** lisa kõik viis avastatud tõendit uurimistoimikusse.

```sql
INSERT INTO case_evidence (evidence_id)
VALUES ('E01'), ('E02A'), ('E02B'), ('E03'), ('E04');
```

Tulemus: 5/5 tõendit registreeritud. Uus võte: INSERT. Kui mõlemat proovi ei tellitud, ei ole E02A avastatud ega registreeritav.

## 5. Reostuse peatamine

**Käsk 8 – tegevused:** lisa reostusallika peatamine (A02) ja järelkontroll (A03) kriisimeeskonna olemasoleva A90 mustandi kõrvale.

```sql
INSERT INTO response_plan (action_id, company_id)
VALUES ('A02', 'C01'), ('A03', NULL);
```

Lisatud tegevused on olekus `draft`; nende käivitamine ei ole veel toimunud.

**Päring 9 – esialgne kogumaksumus:** arvuta kõigi mustandite maksumus.

```sql
SELECT SUM(a.cost) AS total_cost
FROM response_plan AS p
INNER JOIN action_catalog AS a ON p.action_id = a.id
WHERE p.status = 'draft';
```

Tulemus: 10 600 €. Uus võte: SUM. Plaan ei mahu eelarvesse 7500 € ega 6 tunni piirangusse.

**Käsk 10 – eemalda liigne tegevus:**

```sql
DELETE FROM response_plan
WHERE action_id = 'A90' AND status = 'draft';
```

Tulemus: eemaldatud üks ebasobiv mustand. Uus võte: DELETE.

**Päring 11 – kontrolli uut kogumaksumust:**

```sql
SELECT SUM(a.cost) AS total_cost
FROM response_plan AS p
INNER JOIN action_catalog AS a ON p.action_id = a.id
WHERE p.status = 'draft';
```

Tulemus: 3600 €. Ajakulu 3 h.

**Käsk 12 – kinnita sobivad mustandid:**

```sql
UPDATE response_plan
SET status = 'approved'
WHERE action_id IN ('A02', 'A03')
  AND status = 'draft';
```

Tulemus: kinnitatud on kaks tegevust. Uus võte: UPDATE. Nüüd on kasutatud kõiki 18 SQL-võtet.

Vajuta **Käivita reageerimisplaan**. Tegevus A02 peatab allika (3000 €, 2 h); A03 teeb järelkontrolli (600 €, 1 h).

**Päring 13 – järelkontroll:**

```sql
SELECT station_id, warning_ratio
FROM followup_samples
WHERE substance_code = 'CU'
ORDER BY station_id;
```

Tulemus: S03 – 0.8, S04 – 0.9, S05 – 0.7. Kõik kolm uut mõõtmist jäävad mängus alla hoiatussuhtarvu 1. Mängu reostusallikas on peatatud, kuid see ei tähenda ökosüsteemi kohest taastumist.

## 6. Lõpparuanne

Vajuta **Koosta lõpparuanne** ning vali:

- saasteaine: CU – Vask;
- reostuse jõkke sattumise koht: S03 – Puhasti väljalask;
- vastutav ettevõte: C01 – NordMetal;
- juhtumi põhjus: Tootmisseadme rike ja sellest teatamata jätmine;
- tõendid: E01, E02A, E02B, E03, E04.

Vajuta **Esita lõpparuanne**.

| Näitaja | Oodatav tulemus |
| --- | --- |
| Lõpptulemus | Täielik edu |
| Lõpuaeg | 17.00 |
| Kulutatud aeg | 9 h |
| Kulutatud raha | 8100 € |
| Allesjäänud eelarve | 3900 € |
| Allesjäänud aeg | 3 h |
| Keskkonnarisk | 45/100 |
| SQL-võtted | 18/18 |

![Kontrollitud täieliku edu lõpparuanne](screenshots/04-lopparuanne.png)

## SQL-võtete katvuse kontroll

| Võte | Päring/käsk |
| --- | --- |
| SELECT, FROM, DISTINCT, WHERE, võrdlused, AND, OR | 1 |
| COUNT, GROUP BY, ORDER BY | 2 |
| INNER JOIN … ON, LIMIT | 3 |
| IN | 4 |
| LIKE | 6 |
| INSERT | 7, 8 |
| SUM | 9, 11 |
| DELETE | 10 |
| UPDATE | 12 |

Pärast läbimängu kontrolli lõpparuande SQL-oskuste kokkuvõtet. Kui alternatiivne lahendus jättis mõne lugemisvõtte kasutamata, saab enne lõpparuande esitamist uurimise juurde naasta ning puuduvat võtet harjutada. Lubatud andmemuutmiskäsud tuleb sooritada vastavas mänguetapis.

[Tagasi README juurde](../README.md)
