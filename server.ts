import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  app.use(express.json());

  // In-memory cache for schedule weeks
  const scheduleCache = new Map<string, any>();

  // API endpoint for fetching schedule range
  app.get('/api/nhl/schedule', async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res.status(400).json({ error: 'startDate and endDate are required (YYYY-MM-DD)' });
      }

      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return res.status(400).json({ error: 'Invalid date format' });
      }

      // Collect dates to query in 7-day increments
      const datesToQuery: string[] = [];
      let current = new Date(start);
      // Backtrack to previous Monday or start date to ensure week alignment
      while (current <= end) {
        const yyyy = current.getUTCFullYear();
        const mm = String(current.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(current.getUTCDate()).padStart(2, '0');
        datesToQuery.push(`${yyyy}-${mm}-${dd}`);
        // Advance by 7 days
        current.setUTCDate(current.getUTCDate() + 7);
      }

      // Also ensure the end date is covered
      const endStr = `${end.getUTCFullYear()}-${String(end.getUTCMonth() + 1).padStart(2, '0')}-${String(end.getUTCDate()).padStart(2, '0')}`;
      if (!datesToQuery.includes(endStr)) {
        datesToQuery.push(endStr);
      }

      const allGamesMap = new Map<number, any>();

      await Promise.all(
        datesToQuery.map(async (dateStr) => {
          if (scheduleCache.has(dateStr)) {
            const cachedData = scheduleCache.get(dateStr);
            cachedData.gameWeek?.forEach((gw: any) => {
              gw.games?.forEach((game: any) => {
                allGamesMap.set(game.id, game);
              });
            });
            return;
          }

          try {
            const resp = await fetch(`https://api-web.nhle.com/v1/schedule/${dateStr}`, {
              headers: {
                'User-Agent': 'Mozilla/5.0 (NHL-Fantasy-Analyzer)',
                'Accept': 'application/json',
              },
            });
            if (resp.ok) {
              const data = await resp.json();
              scheduleCache.set(dateStr, data);
              data.gameWeek?.forEach((gw: any) => {
                gw.games?.forEach((game: any) => {
                  allGamesMap.set(game.id, game);
                });
              });
            }
          } catch (err) {
            console.error(`Failed to fetch schedule for ${dateStr}:`, err);
          }
        })
      );

      const games = Array.from(allGamesMap.values()).sort((a, b) => 
        new Date(a.startTimeUTC).getTime() - new Date(b.startTimeUTC).getTime()
      );

      res.json({
        totalGames: games.length,
        games,
      });
    } catch (err: any) {
      console.error('Error fetching schedule:', err);
      res.status(500).json({ error: 'Failed to fetch schedule', details: err?.message });
    }
  });

  // Direct proxy for arbitrary NHL API calls
  app.get('/api/nhl/proxy/*', async (req, res) => {
    try {
      const endpoint = (req.params as Record<string, string>)['0'] || '';
      const targetUrl = `https://api-web.nhle.com/v1/${endpoint}`;
      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (NHL-Fantasy-Analyzer)',
          'Accept': 'application/json',
        },
      });
      if (!response.ok) {
        return res.status(response.status).json({ error: 'NHL API error' });
      }
      const data = await response.json();
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NHL Analyzer server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
