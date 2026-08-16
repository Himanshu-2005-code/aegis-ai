import React from 'react';

import { listMockTimelineEvents } from '../../lib/data/mockAegisService';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

export default function TimelineCard() {
  const events = listMockTimelineEvents();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity Timeline</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-4">
          {events.map((event) => (
            <li key={event.id} className="relative pl-5">
              <span className="absolute left-0 top-2 h-2 w-2 rounded-full bg-[var(--aegis-accent)]" aria-hidden="true" />
              <p className="text-sm font-medium">{event.title}</p>
              <p className="text-xs text-[var(--aegis-muted)]">{event.detail}</p>
              <p className="text-[11px] text-[var(--aegis-muted)]">{new Date(event.timestamp).toLocaleString()}</p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
