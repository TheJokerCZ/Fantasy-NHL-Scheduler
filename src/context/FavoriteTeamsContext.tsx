import React, { createContext, useContext, useState, useEffect } from 'react';

interface FavoriteTeamsContextType {
  favoriteTeams: string[];
  isFavorite: (abbrev: string) => boolean;
  toggleFavorite: (abbrev: string) => void;
  clearFavorites: () => void;
  showOnlyFavorites: boolean;
  setShowOnlyFavorites: (show: boolean) => void;
}

const STORAGE_KEY = 'nhl_fantasy_favorite_teams';
const FILTER_STORAGE_KEY = 'nhl_fantasy_filter_favorites';

const FavoriteTeamsContext = createContext<FavoriteTeamsContextType | undefined>(undefined);

export const FavoriteTeamsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [favoriteTeams, setFavoriteTeams] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load favorites from localStorage', e);
    }
    // Default favorites (e.g. popular teams with Czech stars)
    return ['BOS', 'COL', 'CAR', 'NJD'];
  });

  const [showOnlyFavorites, setShowOnlyFavorites] = useState<boolean>(() => {
    try {
      return localStorage.getItem(FILTER_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favoriteTeams));
    } catch (e) {
      console.error('Failed to save favorites to localStorage', e);
    }
  }, [favoriteTeams]);

  useEffect(() => {
    try {
      localStorage.setItem(FILTER_STORAGE_KEY, String(showOnlyFavorites));
    } catch (e) {
      console.error('Failed to save filter to localStorage', e);
    }
  }, [showOnlyFavorites]);

  const isFavorite = (abbrev: string) => {
    return favoriteTeams.includes(abbrev.toUpperCase());
  };

  const toggleFavorite = (abbrev: string) => {
    const upper = abbrev.toUpperCase();
    setFavoriteTeams((prev) => {
      if (prev.includes(upper)) {
        return prev.filter((t) => t !== upper);
      } else {
        return [...prev, upper];
      }
    });
  };

  const clearFavorites = () => {
    setFavoriteTeams([]);
  };

  return (
    <FavoriteTeamsContext.Provider
      value={{
        favoriteTeams,
        isFavorite,
        toggleFavorite,
        clearFavorites,
        showOnlyFavorites,
        setShowOnlyFavorites,
      }}
    >
      {children}
    </FavoriteTeamsContext.Provider>
  );
};

export function useFavoriteTeams() {
  const context = useContext(FavoriteTeamsContext);
  if (!context) {
    throw new Error('useFavoriteTeams must be used within a FavoriteTeamsProvider');
  }
  return context;
}
