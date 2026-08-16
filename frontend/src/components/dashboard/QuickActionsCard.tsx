import Link from 'next/link';
import React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import Button from '../ui/Button';

export default function QuickActionsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Link href="/import">
          <Button size="sm" className="w-full">
            Import Repository
          </Button>
        </Link>
        <Link href="/repositories">
          <Button variant="secondary" size="sm" className="w-full">
            Browse Repositories
          </Button>
        </Link>
        <Link href="/pull-requests">
          <Button variant="ghost" size="sm" className="w-full">
            Open PR Workspace
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
