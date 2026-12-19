# AGENTS.md – Operatsioon: Vaikiv jõgi

## Projekti töövoog

Järgi neid reegleid kogu projekti arendamise jooksul. Projekt on SQL-mäng, milles mängija tegutseb keskkonnainspektorina.

## 1. Issue'd ja vastuvõtukriteeriumid

- Enne iga sisulise muudatuse alustamist loo GitHubis issue või kasuta olemasolevat sobivat issue'd.
- Kirjelda issue's eesmärki, vajalikke muudatusi ja mõõdetavaid vastuvõtukriteeriume.
- Esita vastuvõtukriteeriumid kontrollnimekirjana (`- [ ]`), et iga tingimuse täitmist saaks kontrollida.
- Üks issue käsitleb ühte selgelt piiritletud funktsionaalsust või probleemi. Suuremad ülesanded jaga väiksemateks issue'deks.
- Ära märgi vastuvõtukriteeriumit täidetuks, enne kui oled selle kontrollinud.

## 2. Connextra vormis pealkirjad ja veateated

Kirjuta issue'de pealkirjad ja veateated Connextra (kasutajaloo) vormis:

> [Rollina] soovin [eesmärki], et [kasu või põhjus].

Inglise keeles: `As a [role], I want [goal], so that [benefit].`

Näide funktsionaalsuse issue pealkirjast:

> Keskkonnainspektorina soovin näha seirejaamu kaardil, et saaksin uurida reostuse levikut.

Näide vea issue pealkirjast:

> Mängijana soovin, et vigase SQL-päringu korral kuvataks veateade, et saaksin päringu parandada.

Veateate issue's lisa kasutajaloole vea kordamise sammud, tegelik tulemus, oodatav tulemus ja vastuvõtukriteeriumid. Mängus kuvatav veateade peab olema arusaadav ja aitama mängijal viga parandada.

## 3. Duplikaatide kontrollimine

- Enne uue issue loomist kontrolli GitHubis nii avatud kui ka suletud issue'sid.
- Otsi sama eesmärgi, märksõnade ja sarnaste vigade järgi.
- Kui sobiv issue on juba olemas, kasuta seda või täienda seda uue infoga. Ära loo duplikaati.

## 4. Eraldi tööharud

- Ära arenda otse `main`-harus.
- Enne töö alustamist uuenda kohalikku `main`-haru ning loo iga issue jaoks eraldi tööharu.
- Kasuta selgeid harunimesid, näiteks `feature/12-interactive-map` või `fix/18-query-error`.
- Tee muudatused ainult vastava issue ulatuses. Seo tööharu või pull request issue'ga.
- Kontrolli, et mäng töötab ning kõik issue vastuvõtukriteeriumid on täidetud. Anna kasutajale ülevaade muudatustest ja testitulemustest.

## 5. Kinnitamine, merge ja issue sulgemine

- Enne `main`-harusse ühendamist küsi kasutajalt kinnitust. Ära ühenda ega sulge issue'd enne kinnitust.
- Pärast kinnitust ühenda tööharu muudatused `main`-harusse ühe sisulise commit'ina (squash merge).
- Kasuta selget commit'i sõnumit ja viita issue numbrile.
- Saada muudatused GitHubi kohaliku commit'i ja `git push` abil.
- Pärast edukat push'i kontrolli, et muudatused on GitHubi `main`-harus, ning sulge vastav issue.
- Kustuta lõpetatud tööharu nii kohalikult kui ka GitHubist, kui see sinna push'iti.
- Kui testimine, ühendamine või push ebaõnnestub, ära sulge issue'd; lahenda probleem ja kontrolli uuesti.
- Ära ühenda mitut sõltumatut issue'd üheks suureks commit'iks.

## 6. Projektipõhised nõuded

- Erand: projekti esimene commit sisaldab ainult käesolevat faili `AGENTS.md`. Esimese commit'i puhul ei ole eelnev issue ja tööharu nõutav.
- Lisa README.md, lähtekood, andmed ja muud failid järgnevates sisulistes commit'ides.
- Arenda mängu järk-järgult. GitHubi ajalugu peab selgelt näitama, kuidas mäng valmis.
- Kasuta tegelikku SQLite'i andmebaasi. Mängija kirjutab SQL-i ise ning näeb päringu tegelikku tulemust või veateadet.
- Kontrolli päringute tulemusi või andmebaasi tegelikke muudatusi, mitte ainult SQL-i teksti. Toeta samaväärseid korrektseid lahendusi.
- Hoia mängumootor, andmebaas ja kasutajaliides eraldi, et mängu oleks hiljem võimalik loodusteadus.ee jaoks kohandada.
- Ära lisa repositooriumisse paroole, API-võtmeid ega muid saladusi.
- Dokumenteeri mängu käivitamine, avalik mängulink, andmebaasisüsteem ja versioon ning kõigi 18 kohustusliku SQL-i võimaluse kasutamine README.md failis.
