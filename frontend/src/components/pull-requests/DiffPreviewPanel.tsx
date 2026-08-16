import React from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

const SAMPLE_DIFF = [
  '@@ -210,8 +210,11 @@ def resolve_redirect_url(url, allow_list):',
  "-    if parsed.hostname not in allow_list:",
  "-        return None",
  "+    normalized = normalize_hostname(parsed.hostname)",
  "+    if normalized not in allow_list:",
  "+        return None",
  '     return parsed.geturl()',
];

export default function DiffPreviewPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Diff / Code Review Preview</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-md border border-white/10 bg-black/30 p-3">
          <pre className="font-mono text-xs leading-6 text-cyan-100/90">
            {SAMPLE_DIFF.map((line, index) => (
              <div
                key={index}
                className={
                  line.startsWith('+')
                    ? 'text-emerald-300'
                    : line.startsWith('-')
                      ? 'text-rose-300'
                      : 'text-cyan-100/90'
                }
              >
                {line}
              </div>
            ))}
          </pre>
        </div>
      </CardContent>
    </Card>
  );
}
