import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchTeamRoster } from '../services/fantasyApi';
import { FantasyPlayer, RosterSortField, SortDirection } from '../types/fantasy';

export function useTeamRoster(teamAbbrev: string) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [positionFilter, setPositionFilter] = useState<'ALL' | 'F' | 'D' | 'G'>('ALL');
  const [sortField, setSortField] = useState<RosterSortField>('points');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // React Query hook with persistent stale time to minimize repeated network/database queries
  const {
    data: rawPlayers = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['teamRoster', teamAbbrev],
    queryFn: () => fetchTeamRoster(teamAbbrev),
    staleTime: 1000 * 60 * 30, // 30 minutes cache (Firestore read optimization)
    gcTime: 1000 * 60 * 60,    // 1 hour garbage collection retention
    enabled: !!teamAbbrev,
  });

  // Toggle or set sorting
  const handleSort = (field: RosterSortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      // Default to descending for numeric stats, ascending for name
      setSortDirection(field === 'fullName' ? 'asc' : 'desc');
    }
  };

  // Filtered and sorted players
  const players = useMemo(() => {
    let result = [...rawPlayers];

    // Position filter
    if (positionFilter === 'F') {
      result = result.filter((p) => ['C', 'L', 'R'].includes(p.positionCode));
    } else if (positionFilter === 'D') {
      result = result.filter((p) => p.positionCode === 'D');
    } else if (positionFilter === 'G') {
      result = result.filter((p) => p.positionCode === 'G');
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.positionCode.toLowerCase().includes(q) ||
          String(p.sweaterNumber || '').includes(q)
      );
    }

    // Sorting
    result.sort((a, b) => {
      let valA: any = 0;
      let valB: any = 0;

      switch (sortField) {
        case 'fullName':
          valA = a.fullName.toLowerCase();
          valB = b.fullName.toLowerCase();
          return sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        case 'positionCode':
          valA = a.positionCode;
          valB = b.positionCode;
          return sortDirection === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        case 'fantasyFormScore':
          valA = a.fantasyFormScore;
          valB = b.fantasyFormScore;
          break;
        case 'gamesPlayed':
          valA = a.stats.gamesPlayed;
          valB = b.stats.gamesPlayed;
          break;
        case 'goals':
          valA = a.stats.goals;
          valB = b.stats.goals;
          break;
        case 'assists':
          valA = a.stats.assists;
          valB = b.stats.assists;
          break;
        case 'points':
          valA = a.stats.points;
          valB = b.stats.points;
          break;
        case 'shots':
          valA = a.stats.shots;
          valB = b.stats.shots;
          break;
        case 'plusMinus':
          valA = a.stats.plusMinus;
          valB = b.stats.plusMinus;
          break;
        case 'avgTimeOnIcePerGame':
          valA = a.stats.avgTimeOnIcePerGame;
          valB = b.stats.avgTimeOnIcePerGame;
          break;
        default:
          valA = a.fantasyFormScore;
          valB = b.fantasyFormScore;
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [rawPlayers, positionFilter, searchQuery, sortField, sortDirection]);

  return {
    players,
    allPlayers: rawPlayers,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    searchQuery,
    setSearchQuery,
    positionFilter,
    setPositionFilter,
    sortField,
    sortDirection,
    handleSort,
  };
}
