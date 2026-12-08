import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Ranking[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => setLeaderboard(data.leaderboard))
      .catch((reason: Error) => setError(reason.message));
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      {!leaderboard && !error && <p role="status">Loading leaderboard...</p>}
      {error && <p role="alert">Unable to load leaderboard: {error}</p>}
      {leaderboard && leaderboard.length === 0 && <p>No leaderboard rankings available.</p>}
      {leaderboard && leaderboard.length > 0 && (
        <ol>
          {leaderboard.map((ranking) => (
            <li key={ranking.rank}>{ranking.teamName}: {ranking.totalPoints} points</li>
          ))}
        </ol>
      )}
    </CapabilityCard>
  );
}
