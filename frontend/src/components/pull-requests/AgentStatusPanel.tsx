import React from 'react';

import { listMockAgentActivity } from '../../lib/data/mockAegisService';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import StatusIndicator from '../ui/StatusIndicator';

export default function AgentStatusPanel() {
  const agents = listMockAgentActivity();

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI Agent Activity</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {agents.map((agent) => (
          <div key={agent.id} className="rounded-md border border-white/10 bg-white/[0.02] p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm">{agent.name}</p>
              <StatusIndicator status={agent.status} />
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-[var(--aegis-accent)]" style={{ width: `${agent.progress}%` }} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
