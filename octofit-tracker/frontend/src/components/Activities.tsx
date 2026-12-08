import { useEffect, useState } from 'react';
import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

type Activity = { type: string; minutes: number; points: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>();
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => setActivities(data.activities))
      .catch((reason: Error) => setError(reason.message));
  }, []);

  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points.">
      {!activities && !error && <p role="status">Loading activities...</p>}
      {error && <p role="alert">Unable to load activities: {error}</p>}
      {activities && activities.length === 0 && <p>No activities available.</p>}
      {activities && activities.length > 0 && (
        <ul>
          {activities.map((activity, index) => (
            <li key={index}>{activity.type}: {activity.minutes} minutes, {activity.points} points</li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
