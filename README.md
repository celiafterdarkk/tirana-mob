# Tirana Mob — Bulevardi i Vërtetë

Një lojë strategjike ndërtimi perandorie me temë shqiptare, e ndërtuar vetëm me HTML, CSS dhe JavaScript. Pa biblioteka, pa internet, ruajtje në shfletues.

Qyteti është Tirana: Rezidenca në qendër, Kulla e Sahatit dhe Piramida në horizont, Dajti prapa, Lana që kalon pranë. Paleta vjen nga flamuri — e kuqe, e zezë, ar — me motive qilimi, dhe ndërfaqja përdor vetëm ikona vektoriale, pa emoji.

> **Fiksion.** Historia, partia, kryeministri, ministrja dhe komisari janë të imagjinuar. Loja merret me pushtet, korrupsion dhe protesta si temë, jo me persona realë.

## Luaj

- Më e shpejta: hap `index.html` në shfletues.
- Ose në folderin e projektit:

```text
python -m http.server 8000
```

dhe hap <http://localhost:8000>.

Ruajtja bëhet në `localStorage`. Në **Cilësimet** ke **Kopjo kodin** / **Ngarko kodin** për ta transferuar.

## Historia

Beni kthehet pas dymbëdhjetë vjetësh dhe gjen një letër mbi tavolinën e Nonit: toka i takon «zhvillimit», me vulë ministrie. Nga aty nis një rrugë me gjashtë kapituj:

1. **Kthimi** — Rezidenca në nivelin 2.
2. **Rruga** — protesta e parë dhe 20 mbështetje.
3. **Letra** — besimi i Elirës dhe dosja e parë.
4. **Çmimi i heshtjes** — marrëveshja me komisarin.
5. **Bulevardi** — 55 mbështetje dhe 35 skandal.
6. **Vota** — mocioni i mosbesimit dhe epilogu.

Çdo kapitull hapet me dialog, ka një objektiv që prek sistemet e lojës dhe mbyllet me një skenë. Zgjedhjet ndryshojnë besimin, mbështetjen, skandalin dhe integritetin — dhe epilogu varet nga ato.

## Njerëzit dhe politika

- **Noni** (xhaxhai) — kafeneja; besimi i tij shton prodhimin e lekëve.
- **Drita** (organizatore) — protestat sjellin më shumë mbështetje.
- **Elira** (gazetare) — dosjet nxjerrin më shumë skandal; rruga e saj është edhe ajo e marrëdhënies.
- **Zeka** (komisar) — trysnia e policisë bie më shpejt, ose blihet me zarfe.

Veprimet: **Bisedo** (çdo 40 sekonda), **Dhuratë** (lekë, çdo 3 orë), **Kërko favor** (besim 45, çdo 6 orë). Secili ka pasivë që hapet në besim 30.

Politika ka katër matës: **mbështetje**, **skandal**, **trysni policore** dhe **integritet**. Veprimet janë protesta, publikimi i dosjeve, zarfi, mbledhja e lagjes dhe, në fund, mocioni. Trysnia mbi 70 sjell bastisje; zarfi e ul trysninë por ul integritetin.

Në mes ka një natë me dy telefona: Drita dhe Elira. Zgjedhja jep një pasivë dhe ndryshon epilogun.

## Ndërtimi

- **Mblidh prodhimin** — lekë, armë, mallra, metal. Butoni i artë mbledh gjithçka.
- **Dy radhë ndërtimi** — e dyta hapet me Rezidencën 2.
- **16 kërkime** në katër degë: Biznes, Muskuj, Ndërtim, Qytet.
- **Rekrutë** në katër lloje dhe katër nivele: Rrugë, I stërvitur, Elitë, Fantazmë.
- **Enforcëtorë** me copëza, yje, nivele, gjashtë vende pajisjesh dhe pasivë.
- **Fushata** 24 etapa, me staminë, tentativa dhe **Elitë**.
- **Harta** me territore rivale, koka, burime dhe marshime.
- **Fisi** me ndihma, dhurata, kërkim dhe dyqan.
- **Misione** ditore, porosi çdo 6 orë, 12 arritje.
- **Evenimente**, postë, çantë, kuti, ditari 7-ditor, kazino dhe treg.

**Besa** është mburoja e rezidencës dhe bie sapo sulmon. **Nderi** është monedha e fisit. **Ndikimi** përdoret në fushatë, **fuqia e rrugës** në hartë.

## Pamja

- Qytet izometrik në canvas: fasadë me dritare, kornizë, pragje, ballkone dhe drita të ndezura; çati me kondicionerë, tanke, antena dhe pjata satelitore; skela dhe vinç gjatë ndërtimit.
- Njerëz të animuar: banorë që ecin, roje, protestues me tabela dhe flamuj, furgon policie kur trysnia rritet.
- Cikël ditë/natë sipas orës reale, trafik, tym, zogj, drita rrugësh.
- Hartë taktike me lagje, lumë, liqen dhe Dajt.
- Ndërfaqe me ikona SVG, panele, segmente, portrete vektoriale dhe dialogë.

## Struktura

```text
index.html          faqja dhe HUD-i
css/style.css       sistemi vizual
js/icons.js         komplet ikonash SVG
js/data.js          ndërtesa, kërkime, enforcëtorë, fushatë, hartë, misione
js/story.js         personazhet, dialogët, kapitujt, politika
js/render.js        qyteti, njerëzit dhe harta
js/game.js          ekonomi, beteja, besimi, politika, ruajtja
js/ui.js            ekranet, dialogët, portretet, veprimet
favicon.svg         emblema
```

## Ku të ndryshosh

- `js/story.js` — tekstet e dialogëve, objektivat e kapitujve, veprimet politike.
- `js/data.js` — balancimi i ndërtesave, kërkimeve, fushatës dhe hartës.
- `js/game.js` — formulat e ndikimit, dëmtimit, besimit dhe politikës.
- `js/render.js` — pamja e qytetit: `faceGrid`, `drawRoofProps`, `drawPerson`.

Këshillë balancimi: Rezidenca është porta e progresit. Nëse loja ndihet e ngadaltë, ul `time` dhe `base` te `mansion`, ose rrit `prod` te ndërtesat e para.

## Shënime

- Nuk kërkon internet, llogari apo instalim.
- Të gjitha tekstet janë në shqip.
- Nëse `localStorage` bllokohet, loja punon por nuk ruan; përdor serverin lokal.
