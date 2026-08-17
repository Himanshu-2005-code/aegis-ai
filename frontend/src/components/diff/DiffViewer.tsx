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
        <span className="text-xs text-[var(--aegis-muted)]">{files.length} files</span>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3">
          {files.length === 0 ? (
            <p className="text-sm text-[var(--aegis-muted)]">No diff content available for this review.</p>
          ) : (
            files.map((file) => {
              const isSelected = selectedFile?.id === file.id;
              const isExpanded = expandedFileIds[file.id] ?? true;

              return (
                <div key={file.id} className="overflow-hidden rounded-md border border-white/10 bg-black/20">
                  <button
                    type="button"
                    className={[
                      'flex w-full items-center justify-between gap-3 bg-white/[0.02] px-3 py-2 text-left transition-colors',
                      isSelected ? 'border-b border-white/10' : '',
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
                      <p className="truncate text-sm font-medium text-[var(--aegis-text)]">{file.path}</p>
                      <p className="text-[11px] text-[var(--aegis-muted)]">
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
                    <div className="overflow-x-auto">
                      <pre className="min-w-full divide-y divide-white/5 font-mono text-[11px] leading-6 text-[var(--aegis-text)]">
                        {file.lines.map((line, index) => {
                          const lineStyle =
                            line.type === 'added'
                              ? 'bg-emerald-500/10 text-emerald-200'
                              : line.type === 'removed'
                                ? 'bg-rose-500/10 text-rose-200'
                                : 'text-[var(--aegis-muted)]';

                          return (
                            <div key={`${file.id}-${index}`} className={['flex', lineStyle].join(' ')}>
                              <span className="w-12 shrink-0 border-r border-white/10 px-2 text-right text-[10px] opacity-70">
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
