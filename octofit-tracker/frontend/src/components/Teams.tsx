import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Team = { name: string; mascot?: string; members: string[] };

export default function Teams() {
  const [teams, setTeams] = useState<Team[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((data) => setTeams(data.teams))
      .catch((reason: Error) => setError(reason.message));
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      {!teams && !error && <p role="status">Loading teams...</p>}
      {error && <p role="alert">Unable to load teams: {error}</p>}
      {teams && teams.length === 0 && <p>No teams available.</p>}
      {teams && teams.length > 0 && (
        <ul>
          {teams.map((team, index) => (
            <li key={index}>
              {team.name}{team.members?.length ? ` — ${team.members.join(', ')}` : ''}
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
