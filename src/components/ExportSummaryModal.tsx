import React, { useState } from 'react';
import { X, Copy, Check, FileDown, FileSpreadsheet, Table, Info, Sparkles } from 'lucide-react';
import { GroupedTeamsByGameCount, NHLGame } from '../types/nhl';
import { formatGameCountCzech } from '../lib/dateUtils';
import { exportScheduleToExcel } from '../lib/excelExport';

interface ExportSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupedData: GroupedTeamsByGameCount[];
  allGames: NHLGame[];
  startUtcMs: number;
  endUtcMs: number;
  startDatetime: string;
  endDatetime: string;
  timezone: string;
}

export const ExportSummaryModal: React.FC<ExportSummaryModalProps> = ({
  isOpen,
  onClose,
  groupedData,
  allGames,
  startUtcMs,
  endUtcMs,
  startDatetime,
  endDatetime,
  timezone,
}) => {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'excel' | 'text'>('excel');
  const [excelSuccess, setExcelSuccess] = useState(false);

  if (!isOpen) return null;

  // Filter games inside the window
  const filteredGamesCount = allGames.filter((g) => {
    const gMs = new Date(g.startTimeUTC).getTime();
    return gMs >= startUtcMs && gMs <= endUtcMs;
  }).length;

  // Generate plain text report
  const lines: string[] = [];
  lines.push(`🏒 NHL Fantasy Rozpis zápasů (${startDatetime.replace('T', ' ')} do ${endDatetime.replace('T', ' ')} [${timezone}])`);
  lines.push(`Celkem zápasů v okně: ${filteredGamesCount}`);
  lines.push('='.repeat(70));
  lines.push('');

  groupedData.forEach((group) => {
    if (group.teams.length === 0) return;
    const countTitle = formatGameCountCzech(group.gameCount);
    const teamNames = group.teams
      .map((t) => `${t.team.fullName} [${t.homeGamesCount}D/${t.awayGamesCount}V]`)
      .join(', ');
    lines.push(`• ${countTitle.padEnd(12)}: ${teamNames}`);
  });

  lines.push('');
  lines.push('Vygenerováno v NHL Fantasy Schedule Analyzer');
  const exportText = lines.join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      console.error('Failed to copy to clipboard', e);
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `nhl-fantasy-rozpis-${startDatetime.split('T')[0]}_${endDatetime.split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadExcel = () => {
    try {
      exportScheduleToExcel({
        groupedData,
        allGames,
        startUtcMs,
        endUtcMs,
        startDatetime,
        endDatetime,
        timezone,
      });
      setExcelSuccess(true);
      setTimeout(() => setExcelSuccess(false), 3000);
    } catch (err) {
      console.error('Excel export failed:', err);
      alert('Export do Excelu se nezdařil: ' + (err as Error).message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-2xl bg-[#121620] border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between bg-[#0e121b]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-50 flex flex-wrap items-center gap-2">
                <span>Export rozpisu a zápasů</span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/35">
                  Excel (.xlsx)
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                {startDatetime.replace('T', ' ')} → {endDatetime.replace('T', ' ')} • {filteredGamesCount} zápasů
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1a202e] hover:bg-[#232b3d] border border-slate-600/80 text-slate-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
            aria-label="Zavřít"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-white/[0.08] bg-[#0e121b]/60 px-5 pt-2">
          <button
            onClick={() => setActiveTab('excel')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'excel'
                ? 'border-emerald-400 text-emerald-300 bg-emerald-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Microsoft Excel (.xlsx)</span>
            <span className="text-[9px] bg-emerald-500/20 text-emerald-200 px-1.5 py-0.5 rounded font-mono font-bold">
              Doporučeno
            </span>
          </button>
          <button
            onClick={() => setActiveTab('text')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
              activeTab === 'text'
                ? 'border-red-400 text-red-300 bg-red-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-100'
            }`}
          >
            <Table className="w-4 h-4" />
            <span>Textový souhrn (Discord / TXT)</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 flex-1 overflow-y-auto space-y-4">
          {activeTab === 'excel' ? (
            <div className="space-y-4">
              {/* Highlight Card */}
              <div className="p-4 rounded-xl bg-[#1a202e] border border-emerald-500/30">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="text-xs space-y-1.5">
                    <h4 className="font-bold text-slate-50 text-sm">
                      Přímý import do Excelu jedním otevřením
                    </h4>
                    <p className="text-slate-300 leading-relaxed">
                      Soubor je vytvořen v nativním formátu <strong>Microsoft Excel (.xlsx)</strong>. Jakmile jej po stažení otevřete (např. dvojklikem), Excel zápasy i týmy automaticky a bez jakýchkoliv chyb ihned načte a zformátuje.
                    </p>
                  </div>
                </div>

                {/* Features breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-white/[0.08] text-xs">
                  <div className="p-3 rounded-xl bg-[#121620] border border-slate-700/70 flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-[10px] shrink-0">
                      1
                    </span>
                    <div>
                      <strong className="text-slate-100 block">List: Souhrn týmů</strong>
                      <span className="text-[11px] text-slate-400">
                        Pořadí všech 32 týmů, celkový počet zápasů, rozpad Doma (D) / Venku (V), Off-Nights a Back-to-Back.
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#121620] border border-slate-700/70 flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-[10px] shrink-0">
                      2
                    </span>
                    <div>
                      <strong className="text-slate-100 block">List: Rozpis zápasů</strong>
                      <span className="text-[11px] text-slate-400">
                        Všech {filteredGamesCount} jednotlivých utkání seřazených chronologicky s přesným lokálním datem, časem ({timezone}), dnem v týdnu a arénou.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Big Download Button */}
              <button
                onClick={handleDownloadExcel}
                className={`w-full py-3.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 transition-all shadow-lg ${
                  excelSuccess
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white hover:scale-[1.01]'
                }`}
              >
                {excelSuccess ? (
                  <>
                    <Check className="w-5 h-5 text-white animate-bounce" />
                    <span>Soubor Excel (.xlsx) úspěšně vygenerován a stažen!</span>
                  </>
                ) : (
                  <>
                    <FileSpreadsheet className="w-5 h-5" />
                    <span>Stáhnout sešit Microsoft Excel (.xlsx)</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2 text-[11px] text-slate-400 justify-center">
                <Info className="w-3.5 h-3.5" />
                <span>Kompatibilní s Microsoft Excel, Microsoft 365, Google Sheets, LibreOffice i Apple Numbers.</span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Textový přehled formátovaný pro sociální sítě a chat</span>
                <span className="font-mono text-[11px]">{groupedData.length} skupin zápasů</span>
              </div>
              <textarea
                readOnly
                value={exportText}
                className="w-full h-64 p-3.5 bg-[#0b0e14] border border-slate-700/80 rounded-xl text-xs font-mono text-slate-100 focus:outline-none resize-none selection:bg-red-500 selection:text-white"
              />
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-[#0e121b] border-t border-white/[0.08] flex items-center justify-between">
          {activeTab === 'excel' ? (
            <div className="text-xs text-slate-400">
              Připraveno k otevření v Excelu
            </div>
          ) : (
            <button
              onClick={handleDownloadTxt}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#1a202e] hover:bg-[#232b3d] border border-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-medium transition-colors"
            >
              <FileDown className="w-4 h-4" />
              <span>Stáhnout .txt</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-3.5 py-2 text-slate-300 hover:text-white text-xs font-medium transition-colors"
            >
              Zavřít
            </button>
            {activeTab === 'text' && (
              <button
                onClick={handleCopy}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-md ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-red-600 hover:bg-red-500 text-white'
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Zkopírováno!' : 'Kopírovat text'}</span>
              </button>
            )}
            {activeTab === 'excel' && (
              <button
                onClick={handleDownloadExcel}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Stáhnout .xlsx</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
