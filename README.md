# Operatsioon: Vaikiv jõgi

Keskkonnaalane SQL-uurimismäng, milles mängija tegutseb keskkonnainspektorina. 18. juunil 2027 on Kivijões märgatud hukkunud kalu ja haigeid veelinde. Mängija ülesanne on andmete abil välja selgitada reostuse tekkepõhjus, koguda tõendeid, peatada reostusallikas ning koostada põhjendatud lõpparuanne.

Mängu õppe-eesmärk on harjutada **18 SQL-võtet** päris SQLite'i andmebaasis. Mängu piirkond, ettevõtted, juhtum ja seireandmed on fiktiivsed. Keskkonnarisk ja hoiatussuhtarvud on õppemängu lihtsustatud näitajad, mitte tegeliku keskkonnaseire piirnormid.

## Mängi veebis

**[Ava mäng „Operatsioon: Vaikiv jõgi“](https://silverkaasik.github.io/SQLmang_vaikiv_jogi/)**

Mäng töötab veebibrauseris ja ei vaja eraldi paigaldamist, kontot ega andmebaasiserverit. Andmed ja mänguseis hoitakse brauseris mälus; lehe uuesti laadimine või nupu **Alusta uuesti** kasutamine taastab algseisu.

![Mängu sissejuhatus koos uurimise lähteolukorraga](docs/screenshots/01-sissejuhatus.png)

## Mängujuhend

1. Loe väljakutset ning vajuta **Alusta uurimist**.
2. Loe aktiivse peatüki ülesannet. Vajadusel ava vihje.
3. Vaata andmebaasi skeemist avatud tabeleid, nende veerge ja seoseid.
4. Kirjuta SQL-redaktorisse päring ning vajuta **Käivita päring** või `Ctrl + Enter`. Redaktor pakub süntaksi- ja skeemipõhiseid soovitusi (`Ctrl + Space`).
5. Uuri päringu tegelikku tulemust. Õige tulemus avab järgmise etapi; vale tulemus või SQL-viga lubab uuesti proovida.
6. Langeta kaardil ja tegevusnuppudega uurimisotsuseid. Andmebaasi täiendatakse etapiviisiliselt avastatud andmetega.
7. Koosta lõpparuanne ainult tõendatud järelduste põhjal.

![SQL-redaktor, avatud tabeli skeem, päringu tulemus ja SQL-võtete edenemine](docs/screenshots/02-sql-toolaud.png)

### Mängureeglid

- Algne seis: **08.00**, **12 000 €**, keskkonnarisk **20/100**, uurimisaega **12 tundi**.
- Tähtaeg on kell 20.00. Aeg liigub edasi tasuliste mängutegevuste sooritamisel, mitte päriselt mööduva aja või vigaste SQL-päringute tõttu.
- Varajane kaitsetegevus kulutab 1 h ja 1500 €, kuid vähendab riski 15 punkti võrra (lisandunud tunniriski arvestatakse enne vähendamist).
- Seirejaama kontroll maksab 600 € ja võtab 1 h; ühe kanalisatsiooniproovi võtmine maksab 700 € ja võtab 1 h; ettevõtte kontroll maksab 1000 € ja võtab 2 h.
- Risk suureneb enne reostusallika peatamist 5 punkti iga kulutatud tunni kohta. Pärast peatamist risk enam ei kasva.
- Tegevusi ei saa sooritada üle aja- või rahapiirangu. Juba tehtud tasulisi tegevusi ei saa korrata.
- Tavapärased päringud on lugemiseks. Andmeid saab muuta ainult mängu vastavas etapis ja lubatud tabelites.
- Lõpparuande esitamine lõpetab uurimise. Tulemus võib olla täielik edu, osaline edu või ebaõnnestumine.

### Peatükid

| Peatükk | Ülesanne |
| --- | --- |
| 1. Esimesed ohumärgid | Elanike teadete analüüs ja varajase kaitsetegevuse otsus. |
| 2. Laborianalüüsid | Saasteainete ja suuremate kõrvalekallete leidmine ning kontrollikoha valimine kaardilt. |
| 3. Reostusahela jälitamine | Ettevõtete registri uurimine, kanalisatsiooniproovide võtmine ja kahtlustatava ettevõtte tuvastamine. |
| 4. Vastuolulised dokumendid | Ettevõtte hoolduslogide uurimine ja avastatud tõendite registreerimine. |
| 5. Reostuse peatamine | Reageerimisplaani koostamine, maksumuse arvutamine, plaani kinnitamine ning järelkontroll. |
| 6. Lõpparuanne | Põhjendatud järelduste ja tõendite esitamine, uurimise hindamine. |

Täieliku edu jaoks tuleb tuvastada õige saasteaine, väljalaskepunkt, põhjustaja ja põhjus, esitada kõik viis tõendit, peatada allikas, teha järelkontroll ning lõpetada lubatud raha ja aja piires riskitasemega kuni 50/100. Osaline edu eeldab õige põhjustaja tuvastamist koos seda toetava kanalisatsiooniproovi ja kontrollitõendiga, kuid mõne täieliku edu tingimuse täitmata jäämist. Muul juhul on tulemuseks ebaõnnestumine.

### Täiendavad ekraanipildid

<details>
<summary>Interaktiivne seirejaamade kaart (sisaldab uurimistulemusi)</summary>

![Seirejaamade kaart koos laborianalüüsi tulemustega](docs/screenshots/03-seirejaamad.png)

</details>

<details>
<summary>Täieliku edu lõpparuanne (sisaldab mängu lahendust)</summary>

![Lõpparuanne: täielik edu ja 18 SQL-võtet 18-st](docs/screenshots/04-lopparuanne.png)

</details>

<details>
<summary>Mobiilivaade</summary>

![Mobiilivaates kuvatud ülesanne, skeem ja SQL-redaktor](docs/screenshots/05-mobiilivaade.png)

</details>

## Kasutatud tehnoloogiad

| Tehnoloogia | Kasutus |
| --- | --- |
| HTML5, CSS, JavaScript (ES-moodulid) | Kasutajaliides, interaktiivne kaart ja mänguloogika. |
| Vite 8.4.4 | Arendusserver ja produktsiooniehituse loomine. |
| Node.js 24 | Arenduskeskkond ja automaattestide käivitamine. |
| **SQLite 3.54.1** | Tegelik relatsiooniline andmebaasimootor, versioon kontrollitud päringuga `SELECT sqlite_version();`. |
| sql.js 1.17.0, WebAssembly | SQLite käivitamine brauseris; SQL-päringute ja andmemuudatuste täitmine. |
| CodeMirror 6.0.2, @codemirror/lang-sql 6.10.0 | SQL-redaktor, süntaksi esiletõstmine, täiendamissoovitused ja SQL-võtete tuvastamine. |
| Git, GitHub, GitHub Actions ja GitHub Pages | Versioonihaldus, tööharud, automaattestid ja automaatne veebis avaldamine. |

Versioonid vastavad kontrollitud sõltuvustele failis `package-lock.json`. SQLite'i täpse versiooni saab kontrollida ka mängu SQL-redaktoris.

## Andmebaasi struktuur

SQLite'i andmebaas luuakse failide `data/schema.sql` ja `data/seed.sql` põhjal. Uued tabelid ja andmed avatakse peatükkide arenedes. PK tähistab primaarvõtit ning FK võõrvõtit.

| Tabel | Põhiandmed ja võtmed | Seos |
| --- | --- | --- |
| `stations` | `id` (PK), nimi, tüüp, asukoht jõel | Seirejaamade register |
| `reports` | `id` (PK), `station_id` (FK), kuupäev, loomarühm, kirjeldus | `stations.id` |
| `substances` | `code` (PK), nimi | Saasteainete register |
| `river_samples` | `id` (PK), `station_id`, `substance_code` (FK-d), kuupäev, hoiatussuhtarv | `stations.id`, `substances.code` |
| `companies` | `id` (PK), nimi, sektor, unikaalne `sewer_branch` | Ettevõtete register |
| `company_substances` | `company_id`, `substance_code` (ühine PK, mõlemad FK-d) | `companies.id`, `substances.code` |
| `sewer_samples` | `id` (PK), `branch_id`, `substance_code` (FK-d), hoiatussuhtarv | `companies.sewer_branch`, `substances.code` |
| `inspection_logs` | `id` (PK), `company_id` (FK), logikood, aeg, kirjeldus | `companies.id` |
| `available_evidence` | `id` (PK), kirjeldus, allikas | Tegelikult avastatud tõendid |
| `case_evidence` | `evidence_id` (PK ja FK) | `available_evidence.id` |
| `action_catalog` | `id` (PK), nimi, maksumus, ajakulu | Lubatud tegevuste kataloog |
| `response_plan` | `action_id` (PK ja FK), `company_id` (FK, võib olla NULL), olek | `action_catalog.id`, `companies.id` |
| `followup_samples` | `id` (PK), `station_id`, `substance_code` (FK-d), hoiatussuhtarv | `stations.id`, `substances.code` |

Ühel seirejaamal võib olla mitu teadet ja proovi (üks-mitmele seosed). Ettevõtete ja saasteainete mitu-mitmele seos realiseeritakse seostabeliga `company_substances`. Tõendite registreerimisel seostub iga uurimistoimikusse lisatud rida avastatud tõendiga; tegevusplaani iga rida viitab tegevuste kataloogile. Võõrvõtmed, unikaalsus ja muud piirangud on SQL-skeemis määratud.

Andmebaasi moodul täidab tavapärased päringud eraldatud koopias, nii et lubamatu muutmine ei riku mänguseisu. Tõendite ja reageerimisplaani lubatud muudatused kontrollitakse ning salvestatakse tehingutena. Mängu edenemise kontroll põhineb tegelikul tulemil või andmemuudatusel, mitte ühe etteantud päringustringi võrdlemisel. Samaväärsed korrektsed lahendused on lubatud.

### Projekti struktuur

| Fail või kaust | Ülesanne |
| --- | --- |
| `index.html`, `src/style.css`, `src/main.js` | Mängu vaated, kujundus ja kasutajaliidese sündmused |
| `src/game-engine.js` | Mänguaja, eelarve, riski ja tegevuste arvestus |
| `src/missions.js`, `src/report.js` | Peatükid, ülesannete kontroll, lõpparuande hindamine |
| `src/db.js`, `src/database-core.js` | SQLite'i käivitamine, päringud, skeem ja andmemuudatused |
| `src/map.js` | Interaktiivne seirejaamade kaart ja kanalisatsioonivõrk |
| `src/sql-editor.js`, `src/sql-coverage.js` | SQL-redaktor ja 18 SQL-võtte arvestus |
| `data/` | SQL-skeem, algandmed ja peatükkide andmed |
| `tests/` | Automaattestid |
| `docs/` | SQL-läbimängu juhend ja ekraanipildid |
| `vite.config.js`, `.github/workflows/deploy.yml` | Veebiehituse ja GitHub Pagesi automaatse avaldamise seadistus |

## 18 kohustuslikku SQL-võtet

Mäng loeb SQL-võtteid käivitatud päringutest ja kinnitatud andmemuudatustest. SQL-süntaksi analüüs eristab märksõnu kommentaarides ja tekstiväärtustes olevast sisust. SQL-võtete edenemist näeb andmebaasi skeemi juures ning lõpparuandes. Õppe-eesmärgi katvus on uurimise tulemusest eraldi: alternatiivne õige lahendus võib jätta mõne võtte harjutamiseks.

| Nr | SQL-võte | Näide (päringu osa) | Peatükk ja eesmärk |
| ---: | --- | --- | --- |
| 1 | SELECT | `SELECT station_id` | 1 – vajaliku veeru valimine |
| 2 | FROM | `FROM reports` | 1 – allikatabeli määramine |
| 3 | DISTINCT | `SELECT DISTINCT station_id` | 1 – kordusteta jaamad |
| 4 | WHERE | `WHERE report_date = '2027-06-18'` | 1 – õigel kuupäeval saabunud teated |
| 5 | Võrdlustehted | `warning_ratio > 1` | 2 – kõrvalekalde võrdlemine |
| 6 | AND | `report_date = '2027-06-18' AND animal_group = 'fish'` (vt täispäringut) | 1 – mõlema tingimuse täitmine |
| 7 | OR | `animal_group = 'fish' OR animal_group = 'waterbird'` | 1 – kumbki sobiv loomarühm |
| 8 | IN | `c.sector IN ('metal', 'chemical')` | 3 – sobivate tegevusalade loend |
| 9 | LIKE | `log_code LIKE 'H-%'` | 4 – mustriga logikoodid |
| 10 | ORDER BY | `ORDER BY abnormal_count DESC` | 2 – kõrvalekallete järjestamine |
| 11 | LIMIT | `LIMIT 3` | 2 – kolm suurimat kõrvalekallet |
| 12 | INNER JOIN … ON | `INNER JOIN stations AS s ON r.station_id = s.id` | 2 – proovi ja jaama andmete ühendamine |
| 13 | COUNT | `COUNT(*) AS abnormal_count` | 2 – kõrvalekallete loendamine |
| 14 | SUM | `SUM(a.cost) AS total_cost` | 5 – plaani kogumaksumus |
| 15 | GROUP BY | `GROUP BY substance_code` | 2 – kokkuvõte saasteaine kaupa |
| 16 | INSERT | `INSERT INTO case_evidence (evidence_id) VALUES ('E01');` | 4 – tõendi registreerimine |
| 17 | UPDATE | `UPDATE response_plan SET status = 'approved' WHERE ...` | 5 – valitud tegevuste kinnitamine |
| 18 | DELETE | `DELETE FROM response_plan WHERE action_id = 'A90';` | 5 – sobimatu mustandi eemaldamine |

**[Täielik SQL-läbimäng koos käivitatavate päringute ja oodatavate tulemustega](docs/sql-labimang.md)** – sisaldab mängu lahendust ja on mõeldud õpetajale, testijale või pärast iseseisvat läbimängu kontrollimiseks.

## Kohalik käivitamine

Eeldused: Git ja Node.js 24 koos npm-iga.

```bash
git clone https://github.com/silverkaasik/SQLmang_vaikiv_jogi.git
cd SQLmang_vaikiv_jogi
npm ci
npm run dev
```

Ava terminalis näidatud kohalik veebiaadress (tavaliselt `http://localhost:5173/`). Serveri peatamiseks vajuta terminalis `Ctrl + C`.

Windows PowerShellis võib vajadusel kasutada `npm` asemel `npm.cmd`, näiteks `npm.cmd run dev`.

### Testimine ja produktsiooniehitus

```bash
npm test
npm run build
npm run preview
```

`npm test` käivitab seitse automaattestide faili:

- `database.test.js` – algandmed, SQL-päringud, tabeliseosed ja SQLite'i versioon.
- `game-engine.test.js` – mänguseis, ressursid, risk, ajalimiit ja tegevuste tagasipööramine.
- `missions.test.js` – peatükid, alternatiivsed lahendused, 18 SQL-võtte tervikläbimäng ja lõpptulemused.
- `database-store.test.js` – peatükkide avamine, andmete kaitse, proovid, tõendid ja algseisu taastamine.
- `evidence-registration.test.js` – lubatud tõendite registreerimine ja ebasobivate muudatuste tõkestamine.
- `sql-editor.test.js` – SQL-i märksõna-, tabeli- ja veerusoovitused.
- `sql-coverage.test.js` – SQL-võtete arvestus, kommentaaride ja tekstiväärtuste eristamine ning reset.

Produktsioonifailid luuakse kausta `dist/`; `npm run preview` käivitab nende kontrollimiseks kohaliku eelvaateserveri.

### Avaldamine ja lõppkontroll

GitHub Actions käivitab `main`-haru uuendamisel puhta sõltuvuste paigalduse (`npm ci`), automaattestid ja produktsiooniehituse. Eduka ehituse järel avaldatakse ainult `dist/` sisu GitHub Pagesisse.

Kontrollitud lõppversioon:
- kõik automaattestid ja Vite produktsiooniehitus õnnestusid;
- täieliku edu, osalise edu ning ebaõnnestumise stsenaariumid töötavad;
- kõik 18 SQL-võtet on kasutatud tervikliku läbimängu ajal;
- mäng töötab ka GitHub Pagesi avalikul aadressil, sh SQLite ja kõik kuus peatükki;
- kontrollitud on töölaua- ja mobiilivaadet.

Avaliku testläbimängu tulemus oli **täielik edu**, 18/18 SQL-võtet, 9 h kulutatud aega, 8100 € kulutatud ja 3900 € alles, risk 45/100. Ekraanipildid pärinevad sama lõpliku versiooni testläbimängust.

## Autor

Silver Kaasik
