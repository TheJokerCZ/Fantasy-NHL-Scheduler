# NHL Fantasy Architecture & Firestore Database Model

Kompletní architektura řešení pro automatizovaný systém správy soupisek, výpočtu Fantasy Form Score a detekce přestupů pro Yahoo-style Fantasy NHL aplikaci.

---

## 1. Architektura systému (High-Level Overview)

```
       [ Oficiální NHL API (api-web.nhle.com) ]
                         │
          (Denně v 04:00 ráno přes cron)
                         ▼
   ┌──────────────────────────────────────────────┐
   │    Firebase Cloud Functions (Node 20 / v2)   │
   │  - scheduledNhlRosterSync (04:00 EST)        │
   │  - Stažení všech 32 týmů (club-stats / now)  │
   │  - Výpočet Fantasy Form Score (0-100)        │
   │  - Stavové porovnání starý vs nový tým       │
   └──────────────────────┬───────────────────────┘
                          │ (Dávkový zápis / Batched Writes)
                          ▼
       ┌───────────────────────────────────────┐
       │           Cloud Firestore             │
       │  • /players/{playerId}                │
       │  • /teams/{teamAbbrev}/roster         │
       │  • /transactions/{transactionId}      │
       │  • /sync_logs/{syncId}                │
       └──────────────────┬────────────────────┘
                          │ (Real-time snapshot / React Query Cache)
                          ▼
   ┌──────────────────────────────────────────────┐
   │             React 19 + Tailwind UI           │
   │  • Boční panel (Rosters, Stats, Trades)      │
   │  • Datová tabulka hráčů s dynamickým řazením │
   │  • Časová osa přestupů (Transactions Feed)   │
   │  • Barevně kódovaný Fantasy Form Score       │
   └──────────────────────────────────────────────┘
```

---

## 2. Firestore Databázový Model

### Kolekce: `players`
Primární databáze všech aktivních hráčů NHL s jejich aktuálními sezónními i formovými statistikami.
- **Document ID**: `{playerId}` (např. `"8478402"` pro Connora McDavida)
```json
{
  "id": 8478402,
  "fullName": "Connor McDavid",
  "firstName": "Connor",
  "lastName": "McDavid",
  "currentTeamAbbrev": "EDM",
  "positionCode": "C",
  "sweaterNumber": 97,
  "headshot": "https://assets.nhle.com/mugs/nhl/latest/8478402.png",
  "updatedAt": "2026-10-29T08:00:00Z",
  "stats": {
    "gamesPlayed": 45,
    "goals": 21,
    "assists": 48,
    "points": 69,
    "plusMinus": 14,
    "shots": 142,
    "penaltyMinutes": 18,
    "powerPlayGoals": 5,
    "powerPlayPoints": 22,
    "gameWinningGoals": 4,
    "avgTimeOnIcePerGame": "21:35",
    "shootingPctg": 0.148
  },
  "recentForm": {
    "gamesCount": 5,
    "points": 8,
    "goals": 3,
    "assists": 5,
    "shots": 19,
    "avgToiSeconds": 1310
  },
  "fantasyFormScore": 96,
  "scoreTier": "ELITE"
}
```

### Kolekce: `transactions`
Záznamy o všech pohybech na soupiskách (výměny hráčů, povolání z farmy, umístění na listinu volných hráčů).
- **Document ID**: `tx_{playerId}_{timestamp}`
```json
{
  "id": "tx_8476882_1730192400000",
  "playerId": 8476882,
  "playerName": "Tomáš Hertl",
  "playerHeadshot": "https://assets.nhle.com/mugs/nhl/latest/8476882.png",
  "position": "C",
  "fromTeamAbbrev": "SJS",
  "toTeamAbbrev": "VGK",
  "type": "TRADE",
  "details": "Přestup hráče Tomáš Hertl (C) z týmu SJS do VGK",
  "timestamp": "2026-10-29T08:05:00Z",
  "createdAt": "SERVER_TIMESTAMP"
}
```

### Kolekce: `sync_logs`
Auditní záznam o průběhu každé ranní synchronizace.
```json
{
  "id": "sync_1730192400000",
  "status": "SUCCESS",
  "startedAt": "2026-10-29T08:00:00Z",
  "completedAt": "2026-10-29T08:01:12Z",
  "teamsProcessed": 32,
  "playersUpdated": 780,
  "transactionsDetected": 3
}
```

---

## 3. Matematický model "Fantasy Form Score" (0–100)

Veřejná API NHL neposkytují fantasy hodnocení. Proto je aplikován vážený algoritmus:
$$\text{Score} = (\text{Season Baseline} \times 0.40) + (\text{Recent 5-Games Form} \times 0.60)$$

- **Útočníci (C, LW, RW)**:
  - PPG (Body/zápas): cíl $\ge 1.25$
  - GPG (Góly/zápas): cíl $\ge 0.50$
  - SOG (Střely na branku): cíl $\ge 3.5$
  - TOI (Čas na ledě): cíl $\ge 20$ min
  - PPP (Body v přesilovkách): bonusový násobič
- **Obránci (D)**:
  - Posuzováno s upravenými koeficienty (cíl PPG $\ge 0.85$, TOI $\ge 24$ min) + 8% kompenzační bonus k vyvážení draftové hodnoty vůči útočníkům.
- **Brankáři (G)**:
  - Úspěšnost zákroků (SV%): váha 45 % (benchmark 0.920)
  - Průměr obdržených gólů (GAA): váha 35 % (benchmark 2.30)
  - Procento výher: váha 20 %
- **Kategorizace**:
  - **90–100 [ELITE]**: Absolutní hvězdy ligy v top formě (červený/zlatý glow).
  - **80–89 [HOT]**: První útoky s vysokou produktivitou.
  - **65–79 [SOLID]**: Spolehliví hráči do fantasy rotace.
  - **< 65 [COLD]**: Hráči ve střeleckém útlumu nebo defenzivní specialisté.
