# NHL Fantasy Schedule Analyzer

Webová aplikace pro analýzu rozpisu NHL zápasů ve zvoleném časovém okně (včetně přesného převodu časových pásem SEČ/CET, off-night indikátorů, back-to-back přehledů a exportu do Excelu), soupisek všech 32 týmů s výpočtem **Fantasy Form Score** a ligového bodování.

🌐 **Live web:** https://fantasynhlscheduler.web.app

## Funkce

- **Rozpis & Kalendář (`Rozpis zápasů`)**: Filtrování přesného časového okna (`Od` – `Do` včetně hodin), rozdělení týmů podle počtu zápasů sestupně, počty zápasů doma/venku (`D`/`V`), off-nights (`ON`), back-to-back (`B2B`), mobilní screenshot náhled a export do `.xlsx`.
- **Soupisky & Hráči**: Přehled aktivních soupisek všech 32 NHL klubů včetně sezónních statistik a váženého Fantasy Form Score (0–100).
- **Kanadské bodování & Lídři**: Celoligové pořadí hráčů podle bodů, gólů, asistencí, formy a brankářských metrik.

## Lokální spuštění

```bash
npm install
npm run dev
```

Lokální Express + Vite server poběží na `http://localhost:3000` a proxyuje dotazy na `api-web.nhle.com` přes `/api/nhl/*`.

## Aktualizace dat a nasazení na Firebase Hosting

```bash
# Stažení aktuálního rozpisu sezóny 2026/27 a soupisek do public/data/
npm run sync-data

# Kontrola typů a produkční build
npm run lint
npm run build

# Nasazení na Firebase Hosting (fantasynhlscheduler.web.app)
npx -y firebase-tools@latest deploy --only hosting
```
