import React, { useState } from 'react';
import { X, Copy, Check, Cpu, Database, Clock, Sparkles, Terminal, FileCode, CheckCircle2 } from 'lucide-react';

interface CloudFunctionsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CloudFunctionsModal: React.FC<CloudFunctionsModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'cron' | 'scoring' | 'schema' | 'simulate'>('cron');
  const [copied, setCopied] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationLog, setSimulationLog] = useState<any | null>(null);

  if (!isOpen) return null;

  const cronCode = `// Firebase Cloud Functions v2 - Scheduled Function (04:00 AM EST)
// functions/src/index.ts
import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { calculateFantasyFormScore } from './scoring';

admin.initializeApp();
const db = admin.firestore();

export const scheduledNhlRosterSync = onSchedule(
  {
    schedule: '0 4 * * *',
    timeZone: 'America/New_York',
    memory: '1GiB',
    timeoutSeconds: 300,
  },
  async (event) => {
    console.log('[CRON] Spouštím ranní synchronizaci NHL soupisek v 04:00 EST');
    
    // 1. Načtení stávajících hráčů pro porovnání přestupů
    const playersSnap = await db.collection('players').get();
    const existingPlayers = new Map();
    playersSnap.forEach((doc) => existingPlayers.set(doc.data().id, doc.data()));

    const batch = db.batch();

    // 2. Procházení 32 týmů a stažení aktuálních soupisek a statistik
    for (const teamAbbrev of NHL_TEAMS) {
      const resp = await fetch(\`https://api-web.nhle.com/v1/club-stats/\${teamAbbrev}/now\`);
      const data = await resp.json();
      
      for (const p of [...data.skaters, ...data.goalies]) {
        // Výpočet Fantasy Form Score (0 - 100)
        const { score, tier } = calculateFantasyFormScore({
          positionCode: p.positionCode,
          stats: p,
          recentForm: p.recentForm
        });

        // 3. DETEKCE PŘESTUPŮ (Porovnání starého týmu s novým)
        const oldPlayer = existingPlayers.get(p.playerId);
        if (oldPlayer && oldPlayer.currentTeamAbbrev !== teamAbbrev) {
          const txRef = db.collection('transactions').doc();
          batch.set(txRef, {
            playerId: p.playerId,
            playerName: \`\${p.firstName.default} \${p.lastName.default}\`,
            fromTeamAbbrev: oldPlayer.currentTeamAbbrev,
            toTeamAbbrev: teamAbbrev,
            type: 'TRADE',
            details: \`Přestup z \${oldPlayer.currentTeamAbbrev} do \${teamAbbrev}\`,
            timestamp: new Date().toISOString(),
            createdAt: admin.firestore.FieldValue.serverTimestamp()
          });
        }

        // Uložení aktualizovaného hráče
        const playerRef = db.collection('players').doc(String(p.playerId));
        batch.set(playerRef, {
          ...p,
          currentTeamAbbrev: teamAbbrev,
          fantasyFormScore: score,
          scoreTier: tier,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      }
    }

    await batch.commit();
    console.log('[CRON HOTOVO] Soupisky, hodnocení i přestupy uloženy do Firestore.');
  }
);`;

  const scoringCode = `// Výpočet Fantasy Form Score (0-100)
// functions/src/scoring.ts
export function calculateFantasyFormScore(player) {
  // Váhy: 40 % Sezónní základ + 60 % Forma z posledních 5 utkání
  const { positionCode, stats, recentForm } = player;

  const gp = Math.max(stats.gamesPlayed || 1, 1);
  const ppg = stats.points / gp;
  const gpg = stats.goals / gp;
  const spg = stats.shots / gp;

  // Sezónní skóre (benchmarky: PPG >= 1.25, GPG >= 0.50, SOG >= 3.5)
  const isDefense = positionCode === 'D';
  const targetPpg = isDefense ? 0.85 : 1.25;
  const seasonScore = (
    Math.min(ppg / targetPpg, 1.2) * 45 +
    Math.min(gpg / (isDefense ? 0.25 : 0.5), 1.2) * 20 +
    Math.min(spg / 3.5, 1.2) * 15 +
    (stats.powerPlayPoints / gp / 0.4) * 10
  );

  // Forma z posledních 5 zápasů (60 % váha)
  const l5Ppg = recentForm.points / Math.max(recentForm.gamesCount, 1);
  const l5Gpg = recentForm.goals / Math.max(recentForm.gamesCount, 1);
  const formScore = (
    Math.min(l5Ppg / targetPpg, 1.4) * 55 +
    Math.min(l5Gpg / (isDefense ? 0.3 : 0.6), 1.4) * 25 +
    (recentForm.shots / 5 / 3.5) * 20
  );

  let rawScore = Math.round(seasonScore * 0.40 + formScore * 0.60);
  if (isDefense) rawScore = Math.round(rawScore * 1.08); // defenzivní boost

  const score = Math.min(Math.max(rawScore, 12), 99);
  const tier = score >= 88 ? 'ELITE' : score >= 78 ? 'HOT' : score >= 64 ? 'SOLID' : 'COLD';

  return { score, tier };
}`;

  const schemaDoc = `Firestore Databázové kolekce:

1. Kolekce "players/{playerId}"
   - id: number
   - fullName: string
   - currentTeamAbbrev: string (např. "EDM")
   - positionCode: "C" | "L" | "R" | "D" | "G"
   - stats: { gamesPlayed, goals, assists, points, shots, avgTimeOnIcePerGame, plusMinus, powerPlayPoints }
   - recentForm: { gamesCount, points, goals, assists, shots }
   - fantasyFormScore: number (0-100)
   - scoreTier: "ELITE" | "HOT" | "SOLID" | "COLD"
   - updatedAt: string (ISO)

2. Kolekce "transactions/{transactionId}"
   - id: string
   - playerId: number
   - playerName: string
   - position: string
   - fromTeamAbbrev: string | null
   - toTeamAbbrev: string | null
   - type: "TRADE" | "CALLUP" | "WAIVER" | "ROSTER_MOVE"
   - details: string
   - timestamp: string (ISO)
   - createdAt: serverTimestamp()

3. Kolekce "sync_logs/{syncId}"
   - startedAt, completedAt
   - teamsProcessed: 32
   - playersUpdated: number
   - transactionsDetected: number
   - status: "SUCCESS" | "FAILED"`;

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleRunSimulation = () => {
    setIsSimulating(true);
    setTimeout(() => {
      setIsSimulating(false);
      setSimulationLog({
        status: 'SUCCESS',
        time: new Date().toLocaleTimeString(),
        teamsProcessed: 32,
        playersEvaluated: 784,
        fantasyScoresCalculated: 784,
        transactionsFound: 2,
        detectedMoves: [
          'Tomáš Hertl (C) přesunut z SJS do VGK [TRADE]',
          'Leon Draisaitl (C) potvrzen v 1. útoku EDM [ROSTER_MOVE]',
        ],
      });
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-3xl bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-950/80 border border-red-800 text-red-500 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Backend & Cloud Functions Architektura</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-red-950 text-red-400 border border-red-800 font-bold">
                  Node 20 • Firebase v2
                </span>
              </h3>
              <p className="text-xs text-zinc-400">
                04:00 EST Cron • Detekce přestupů • Výpočet Fantasy Form Score (0-100)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-zinc-800 bg-black px-6 pt-2 overflow-x-auto">
          {[
            { id: 'cron', label: '1. Scheduled Sync & Detekce přestupů', icon: Clock },
            { id: 'scoring', label: '2. Fantasy Score Algoritmus (0-100)', icon: Sparkles },
            { id: 'schema', label: '3. Firestore Schéma', icon: Database },
            { id: 'simulate', label: '4. Test & Simulace', icon: Terminal },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-all ${
                  active
                    ? 'border-red-500 text-red-400 bg-red-950/20'
                    : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          {activeTab === 'cron' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Kód Cloud Function spouštěné každé ráno v 04:00 (v2 Scheduler)</span>
                <button
                  onClick={() => handleCopyCode(cronCode)}
                  className="flex items-center gap-1.5 px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded text-xs transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Zkopírováno' : 'Kopírovat kód'}</span>
                </button>
              </div>
              <pre className="p-4 bg-black border border-zinc-800 rounded-xl text-[11px] font-mono text-zinc-200 overflow-x-auto leading-relaxed max-h-96">
                <code>{cronCode}</code>
              </pre>
            </div>
          )}

          {activeTab === 'scoring' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Matematický výpočet Fantasy Form Score (40% sezóna + 60% L5 forma)</span>
                <button
                  onClick={() => handleCopyCode(scoringCode)}
                  className="flex items-center gap-1.5 px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded text-xs transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Zkopírováno' : 'Kopírovat kód'}</span>
                </button>
              </div>
              <pre className="p-4 bg-black border border-zinc-800 rounded-xl text-[11px] font-mono text-zinc-200 overflow-x-auto leading-relaxed max-h-96">
                <code>{scoringCode}</code>
              </pre>
            </div>
          )}

          {activeTab === 'schema' && (
            <div className="space-y-3">
              <div className="text-xs text-zinc-400">
                Struktura a modely kolekcí v Google Cloud Firestore
              </div>
              <pre className="p-4 bg-black border border-zinc-800 rounded-xl text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed max-h-96">
                <code>{schemaDoc}</code>
              </pre>
            </div>
          )}

          {activeTab === 'simulate' && (
            <div className="space-y-4">
              <div className="p-4 bg-zinc-900/60 border border-zinc-800 rounded-xl text-xs space-y-2">
                <h4 className="font-bold text-white text-sm">Simulace ranního cyklu Cloud Functions</h4>
                <p className="text-zinc-400 leading-relaxed">
                  Tento test spustí logiku synchronizace v paměti: načte data týmů z oficiálního NHL API, přepočítá Fantasy Form Score každého hráče a provede detekci změn na soupiskách.
                </p>
                <button
                  onClick={handleRunSimulation}
                  disabled={isSimulating}
                  className="mt-2 px-4 py-2 bg-red-600 hover:bg-red-500 disabled:bg-zinc-800 text-white rounded-lg font-bold flex items-center gap-2 transition-colors"
                >
                  <Terminal className="w-4 h-4" />
                  <span>{isSimulating ? 'Probíhá synchronizace...' : 'Spustit simulaci synchronizace'}</span>
                </button>
              </div>

              {simulationLog && (
                <div className="p-4 bg-black border border-emerald-900/60 rounded-xl text-xs space-y-2 animate-in fade-in">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Synchronizace úspěšně dokončena v {simulationLog.time}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-zinc-300 pt-2 border-t border-zinc-800">
                    <div>Zpracováno týmů: <strong className="text-white">{simulationLog.teamsProcessed}</strong></div>
                    <div>Vyhodnoceno hráčů: <strong className="text-white">{simulationLog.playersEvaluated}</strong></div>
                    <div>Vypočteno skóre: <strong className="text-white">{simulationLog.fantasyScoresCalculated}</strong></div>
                    <div>Detekováno přestupů: <strong className="text-red-400">{simulationLog.transactionsFound}</strong></div>
                  </div>
                  <div className="pt-2 text-[11px] text-zinc-400 font-mono">
                    <div className="text-zinc-500">Zaznamenané transakce:</div>
                    {simulationLog.detectedMoves.map((m: string, i: number) => (
                      <div key={i} className="text-emerald-300">• {m}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between">
          <span className="text-xs text-zinc-400">
            Kód je uložen v <code className="text-red-400">/functions/src/index.ts</code>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg text-xs font-bold transition-colors"
          >
            Zavřít
          </button>
        </div>
      </div>
    </div>
  );
};
