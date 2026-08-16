import React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from './Card';

type EmptyStateProps = {
  title: string;
  description: string;
  action?: React.ReactNode;
};

export default function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-[var(--aegis-muted)]">
        <p>{description}</p>
        {action ? <div>{action}</div> : null}
      </CardContent>
    </Card>
  );
}
