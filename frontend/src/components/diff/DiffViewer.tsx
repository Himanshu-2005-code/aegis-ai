import React, { useState } from 'react';

import type { DiffFile } from '../../types/domain';
import Button from '../ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

const defaultFiles: DiffFile[] = [];

type DiffViewerProps = {
  files?: DiffFile[];
};

export default function DiffViewer({ files = defaultFiles }: DiffViewerProps) {
  const [selectedFileId, setSelectedFileId] = useState<string>(files[0]?.id ?? '');
  const [expandedFileIds, setExpandedFileIds] = useState<Record<string, boolean>>(() =>
    Object.fromEntries((files || []).map((file) => [file.id, true]))
  );

  const selectedFile = files.find((file) => file.id === selectedFileId) ?? files[0];

  const toggleFile = (fileId: string) => {
    setExpandedFileIds((current) => ({
      ...current,
      [fileId]: !current[fileId],
    }));
  };

  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-3">
        <CardTitle>Diff Viewer</CardTitle>
        <span className="hud-label">{files.length} files</span>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="stagger grid gap-3">
          {files.length === 0 ? (
            <p className="text-sm text-[var(--aegis-muted)]">No diff content available for this review.</p>
          ) : (
            files.map((file) => {
              const isSelected = selectedFile?.id === file.id;
              const isExpanded = expandedFileIds[file.id] ?? true;

              return (
                <div
                  key={file.id}
                  className={[
                    'overflow-hidden border bg-black/30 transition-colors',
                    isSelected ? 'border-aegis-accent/40' : 'border-paper/10 hover:border-paper/25',
                  ].join(' ')}
                >
                  <button
                    type="button"
                    className={[
                      'flex w-full items-center justify-between gap-3 border-l-2 px-3 py-2 text-left transition-colors',
                      isSelected
                        ? 'border-b border-b-paper/10 border-l-aegis-accent bg-aegis-accent/[0.06]'
                        : 'border-l-transparent bg-paper/[0.02] hover:bg-paper/[0.04]',
                    ].join(' ')}
                    onClick={() => {
                      setSelectedFileId(file.id);
                      setExpandedFileIds((current) => ({
                        ...current,
                        [file.id]: current[file.id] ?? true,
                      }));
                    }}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs text-[var(--aegis-text)]">{file.path}</p>
                      <p className="font-mono text-[11px] text-[var(--aegis-muted)]">
                        +{file.additions} · -{file.deletions}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleFile(file.id);
                        }}
                      >
                        {isExpanded ? 'Collapse' : 'Expand'}
                      </Button>
                    </div>
                  </button>

                  {isExpanded && isSelected ? (
                    <div className="animate-rise overflow-x-auto">
                      <pre className="min-w-full divide-y divide-paper/5 font-mono text-[11px] leading-6 text-[var(--aegis-text)]">
                        {file.lines.map((line, index) => {
                          const lineStyle =
                            line.type === 'added'
                              ? 'border-l-2 border-aegis-radar bg-aegis-radar/[0.08] text-green-100'
                              : line.type === 'removed'
                                ? 'border-l-2 border-danger bg-danger/[0.08] text-red-100'
                                : 'border-l-2 border-transparent text-[var(--aegis-muted)]';

                          return (
                            <div key={`${file.id}-${index}`} className={['flex', lineStyle].join(' ')}>
                              <span className="w-12 shrink-0 border-r border-paper/10 px-2 text-right text-[10px] opacity-70">
                                {line.type === 'added'
                                  ? line.newLineNumber ?? ''
                                  : line.type === 'removed'
                                    ? line.oldLineNumber ?? ''
                                    : line.newLineNumber ?? line.oldLineNumber ?? ''}
                              </span>
                              <span className="px-3">{line.content || ' '}</span>
                            </div>
                          );
                        })}
                      </pre>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
