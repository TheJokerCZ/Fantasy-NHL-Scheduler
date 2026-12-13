import * as XLSX from 'xlsx';
import { GroupedTeamsByGameCount, NHLGame, NHL_TEAMS } from '../types/nhl';
import { formatGameTimeInTz, getNhlGameDateKey } from './dateUtils';
import { buildNhlSlateCounts, isCountableRegularSeasonGame } from '../services/nhlApi';

interface ExportToExcelParams {
  groupedData: GroupedTeamsByGameCount[];
  allGames: NHLGame[];
  startUtcMs: number;
  endUtcMs: number;
  startDatetime: string;
  endDatetime: string;
  timezone: string;
}

/**
 * Generates and downloads a native Microsoft Excel (.xlsx) file containing:
 * 1. Sheet "Souhrn týmů" - ranking of all 32 NHL teams with game counts, home/away splits, off-nights, B2B, and opponents.
 * 2. Sheet "Všechny zápasy" - granular list of every game in the filtered window with local Czech dates, times, days, and teams.
 */
export function exportScheduleToExcel({
  groupedData,
  allGames,
  startUtcMs,
  endUtcMs,
  startDatetime,
  endDatetime,
  timezone,
}: ExportToExcelParams): void {
  const wb = XLSX.utils.book_new();

  // -------------------------------------------------------------
  // Sheet 1: SOUHRN TÝMŮ (Team Summary & Fantasy Ranking)
  // -------------------------------------------------------------
  const summaryRows: any[] = [];

  // Header info row
  summaryRows.push([
    'NHL FANTASY ROZPIS - SOUHRN TÝMŮ',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    `Časové okno: ${startDatetime.replace('T', ' ')} až ${endDatetime.replace('T', ' ')} (${timezone})`,
  ]);
  summaryRows.push([]); // empty line

  // Column Headers
  summaryRows.push([
    'Pořadí',
    'Zkratka',
    'Tým NHL',
    'Konference',
    'Divize',
    'Počet zápasů',
    'Doma (D)',
    'Venku (V)',
    'Off-Nights (ON)',
    'Back-to-Back (B2B)',
    'Rozpis soupeřů v okně',
  ]);

  let rank = 1;
  groupedData.forEach((group) => {
    group.teams.forEach((teamStats) => {
      const opponentsStr = teamStats.games
        .map((g) => {
          const loc = g.isHome ? 'vs' : '@';
          const onTag = g.isOffNight ? ' [ON]' : '';
          const b2bTag = g.isBackToBack ? ' [B2B]' : '';
          return `${loc} ${g.opponentAbbrev} (${g.localDateFormatted} ${g.localTimeFormatted})${onTag}${b2bTag}`;
        })
        .join(', ');

      summaryRows.push([
        rank++,
        teamStats.team.abbrev,
        teamStats.team.fullName,
        teamStats.team.conference,
        teamStats.team.division,
        teamStats.gameCount,
        teamStats.homeGamesCount,
        teamStats.awayGamesCount,
        teamStats.offNightGamesCount,
        teamStats.b2bCount,
        opponentsStr,
      ]);
    });
  });

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);

  // Set column widths for Summary
  wsSummary['!cols'] = [
    { wch: 8 },  // Pořadí
    { wch: 10 }, // Zkratka
    { wch: 26 }, // Tým NHL
    { wch: 14 }, // Konference
    { wch: 15 }, // Divize
    { wch: 14 }, // Počet zápasů
    { wch: 10 }, // Doma
    { wch: 11 }, // Venku
    { wch: 15 }, // Off-Nights
    { wch: 18 }, // Back-to-Back
    { wch: 60 }, // Rozpis soupeřů
  ];

  XLSX.utils.book_append_sheet(wb, wsSummary, 'Souhrn týmů');

  // -------------------------------------------------------------
  // Sheet 2: VŠECHNY ZÁPASY (Detailed Games List)
  // -------------------------------------------------------------
  const gamesRows: any[] = [];

  gamesRows.push([
    'NHL ROZPIS ZÁPASŮ - JEDNOTLIVÁ UTKÁNÍ',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    `Lokální pásmo: ${timezone}`,
  ]);
  gamesRows.push([]); // empty line

  gamesRows.push([
    'Číslo',
    'Datum',
    'Čas začátku',
    'Den v týdnu',
    'Domácí tým (zkratka)',
    'Domácí tým',
    'Hostující tým (zkratka)',
    'Hostující tým',
    'Zápas',
    'Off-Night (≤ 8 záp.)',
    'Aréna / Místo',
    'Čas UTC',
    'NHL Game ID',
  ]);

  const slateCounts = buildNhlSlateCounts(allGames);

  // Filter countable regular-season games inside the window and sort chronologically
  const windowGames = allGames
    .filter((g) => {
      if (!isCountableRegularSeasonGame(g)) return false;
      const gMs = new Date(g.startTimeUTC).getTime();
      return gMs >= startUtcMs && gMs <= endUtcMs;
    })
    .sort((a, b) => new Date(a.startTimeUTC).getTime() - new Date(b.startTimeUTC).getTime());

  windowGames.forEach((game, idx) => {
    const timeInfo = formatGameTimeInTz(game.startTimeUTC, timezone);
    const offNight = (slateCounts.get(getNhlGameDateKey(game.startTimeUTC)) ?? 99) <= 8;
    const homeAbbrev = game.homeTeam?.abbrev || '';
    const awayAbbrev = game.awayTeam?.abbrev || '';
    const homeTeamInfo = NHL_TEAMS[homeAbbrev];
    const awayTeamInfo = NHL_TEAMS[awayAbbrev];

    const homeFullName = homeTeamInfo?.fullName || homeAbbrev;
    const awayFullName = awayTeamInfo?.fullName || awayAbbrev;

    gamesRows.push([
      idx + 1,
      timeInfo.formattedDate,
      timeInfo.formattedTime,
      timeInfo.dayName,
      homeAbbrev,
      homeFullName,
      awayAbbrev,
      awayFullName,
      `${homeFullName} vs. ${awayFullName}`,
      offNight ? 'ANO' : 'NE',
      game.venue?.default || '',
      game.startTimeUTC,
      game.id,
    ]);
  });

  const wsGames = XLSX.utils.aoa_to_sheet(gamesRows);

  wsGames['!cols'] = [
    { wch: 8 },  // Číslo
    { wch: 14 }, // Datum
    { wch: 13 }, // Čas
    { wch: 14 }, // Den v týdnu
    { wch: 10 }, // Domácí zkratka
    { wch: 25 }, // Domácí tým
    { wch: 10 }, // Hosté zkratka
    { wch: 25 }, // Hosté tým
    { wch: 38 }, // Zápas
    { wch: 22 }, // Off-Night
    { wch: 25 }, // Aréna
    { wch: 22 }, // UTC
    { wch: 14 }, // ID
  ];

  XLSX.utils.book_append_sheet(wb, wsGames, 'Rozpis zápasů');

  // Generate file name based on date window
  const cleanStart = startDatetime.replace(/[:T]/g, '-').slice(0, 16);
  const cleanEnd = endDatetime.replace(/[:T]/g, '-').slice(0, 16);
  const fileName = `NHL_Fantasy_Rozpis_${cleanStart}_do_${cleanEnd}.xlsx`;

  // Write and trigger download in browser
  XLSX.writeFile(wb, fileName, { compression: true });
}
