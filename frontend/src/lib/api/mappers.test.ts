import { describe, expect, it } from 'vitest';

import type { ApiChangedFile, ApiFinding, ApiPullRequest, ApiRepository } from './types';
import {
  normalizeAnalysisStatus,
  normalizeFindingStatus,
  normalizeGithubReviewStatus,
  normalizePullRequestState,
  normalizeRepositoryStatus,
  normalizeSeverity,
  toDiffFile,
  toFinding,
  toFindingCategory,
  toPullRequestSummary,
  toRepositorySummary,
} from './mappers';

function makeRepository(overrides: Partial<ApiRepository> = {}): ApiRepository {
  return {
    id: 1,
    github_id: 123,
    owner: 'octocat',
    name: 'hello-world',
    full_name: 'octocat/hello-world',
    url: 'https://github.com/octocat/hello-world',
    default_branch: 'main',
    language: 'TypeScript',
    status: 'active',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
    ...overrides,
  };
}

function makePullRequest(overrides: Partial<ApiPullRequest> = {}): ApiPullRequest {
  return {
    id: 10,
    repository_id: 1,
    number: 42,
    title: 'Add feature',
    description: null,
    author: 'octocat',
    source_branch: 'feature',
    target_branch: 'main',
    state: 'open',
    github_url: 'https://github.com/octocat/hello-world/pull/42',
    github_created_at: null,
    github_updated_at: null,
    changed_files: 2,
    additions: 10,
    deletions: 3,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-02T00:00:00Z',
    ...overrides,
  };
}

function makeFinding(overrides: Partial<ApiFinding> = {}): ApiFinding {
  return {
    id: 5,
    analysis_run_id: 1,
    severity: 'high',
    status: 'open',
    title: 'Debug statement left in code',
    description: 'A print() call was added.',
    file_path: 'app/main.py',
    line_number: 12,
    rule_id: 'DEBUG_STATEMENT',
    confidence: 0.9,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('normalizeRepositoryStatus', () => {
  it('defaults to healthy for an unrecognized or missing status', () => {
    expect(normalizeRepositoryStatus(undefined)).toBe('healthy');
    expect(normalizeRepositoryStatus(null)).toBe('healthy');
    expect(normalizeRepositoryStatus('active')).toBe('healthy');
  });

  it('maps paused/inactive statuses to paused', () => {
    expect(normalizeRepositoryStatus('paused')).toBe('paused');
    expect(normalizeRepositoryStatus('inactive')).toBe('paused');
  });

  it('maps warning/error/attention statuses to attention', () => {
    expect(normalizeRepositoryStatus('needs_attention')).toBe('attention');
    expect(normalizeRepositoryStatus('warning')).toBe('attention');
    expect(normalizeRepositoryStatus('error')).toBe('attention');
  });

  it('is case-insensitive', () => {
    expect(normalizeRepositoryStatus('PAUSED')).toBe('paused');
  });
});

describe('normalizePullRequestState', () => {
  it('defaults to open', () => {
    expect(normalizePullRequestState(undefined)).toBe('open');
    expect(normalizePullRequestState('draft')).toBe('open');
  });

  it('recognizes merged and closed', () => {
    expect(normalizePullRequestState('merged')).toBe('merged');
    expect(normalizePullRequestState('closed')).toBe('closed');
  });
});

describe('normalizeAnalysisStatus', () => {
  it('defaults to queued for anything unrecognized', () => {
    expect(normalizeAnalysisStatus(undefined)).toBe('queued');
    expect(normalizeAnalysisStatus('pending')).toBe('queued');
  });

  it('passes through the known statuses', () => {
    expect(normalizeAnalysisStatus('completed')).toBe('completed');
    expect(normalizeAnalysisStatus('running')).toBe('running');
    expect(normalizeAnalysisStatus('failed')).toBe('failed');
  });
});

describe('normalizeGithubReviewStatus', () => {
  it('defaults to not_published', () => {
    expect(normalizeGithubReviewStatus(undefined)).toBe('not_published');
    expect(normalizeGithubReviewStatus('bogus')).toBe('not_published');
  });

  it('passes through the known statuses', () => {
    expect(normalizeGithubReviewStatus('published')).toBe('published');
    expect(normalizeGithubReviewStatus('publishing')).toBe('publishing');
    expect(normalizeGithubReviewStatus('failed')).toBe('failed');
  });
});

describe('normalizeFindingStatus', () => {
  it('defaults to open', () => {
    expect(normalizeFindingStatus(undefined)).toBe('open');
  });

  it('passes through resolved and dismissed', () => {
    expect(normalizeFindingStatus('resolved')).toBe('resolved');
    expect(normalizeFindingStatus('dismissed')).toBe('dismissed');
  });
});

describe('normalizeSeverity', () => {
  it('defaults to info', () => {
    expect(normalizeSeverity(undefined)).toBe('info');
    expect(normalizeSeverity('unknown')).toBe('info');
  });

  it('passes through the known severities', () => {
    expect(normalizeSeverity('critical')).toBe('critical');
    expect(normalizeSeverity('high')).toBe('high');
    expect(normalizeSeverity('medium')).toBe('medium');
    expect(normalizeSeverity('low')).toBe('low');
  });
});

describe('toRepositorySummary', () => {
  it('never fabricates stars or open issue counts', () => {
    const summary = toRepositorySummary(makeRepository());
    expect(summary.stars).toBeNull();
    expect(summary.openIssues).toBeNull();
  });

  it('defaults pullRequestCount to 0 when not provided', () => {
    const summary = toRepositorySummary(makeRepository());
    expect(summary.pullRequestCount).toBe(0);
  });

  it('threads through an explicit pullRequestCount', () => {
    const summary = toRepositorySummary(makeRepository(), 7);
    expect(summary.pullRequestCount).toBe(7);
  });

  it('falls back to owner/name when full_name is empty', () => {
    const summary = toRepositorySummary(makeRepository({ full_name: '' }));
    expect(summary.fullName).toBe('octocat/hello-world');
  });

  it('falls back to Unknown when language is null', () => {
    const summary = toRepositorySummary(makeRepository({ language: null }));
    expect(summary.language).toBe('Unknown');
  });
});

describe('toPullRequestSummary', () => {
  it('defaults analysisStatus to queued when not provided', () => {
    const summary = toPullRequestSummary(makePullRequest(), 'octocat/hello-world');
    expect(summary.analysisStatus).toBe('queued');
  });

  it('threads through an explicit analysisStatus', () => {
    const summary = toPullRequestSummary(makePullRequest(), 'octocat/hello-world', 'completed');
    expect(summary.analysisStatus).toBe('completed');
  });

  it('carries the repository full name and PR identity through', () => {
    const summary = toPullRequestSummary(makePullRequest(), 'octocat/hello-world');
    expect(summary.repositoryFullName).toBe('octocat/hello-world');
    expect(summary.number).toBe(42);
    expect(summary.title).toBe('Add feature');
  });
});

describe('toFindingCategory', () => {
  it('defaults to quality for null, undefined, or an unrecognized rule id', () => {
    expect(toFindingCategory(null)).toBe('quality');
    expect(toFindingCategory(undefined)).toBe('quality');
    expect(toFindingCategory('TODO_ADDED')).toBe('quality');
  });

  it('maps every known AI rule id to its category', () => {
    expect(toFindingCategory('AI_SECURITY')).toBe('security');
    expect(toFindingCategory('AI_PERFORMANCE')).toBe('performance');
    expect(toFindingCategory('AI_ARCHITECTURE')).toBe('architecture');
    expect(toFindingCategory('AI_BUG')).toBe('bug');
    expect(toFindingCategory('AI_CORRECTNESS')).toBe('bug');
    expect(toFindingCategory('AI_MAINTAINABILITY')).toBe('quality');
  });
});

describe('toFinding', () => {
  it('attributes rule IDs prefixed AI_ to the AI Reviewer', () => {
    const finding = toFinding(10, makeFinding({ rule_id: 'AI_HARDCODED_SECRET' }));
    expect(finding.agent).toBe('AI Reviewer');
  });

  it('attributes everything else to the deterministic rule engine', () => {
    const finding = toFinding(10, makeFinding({ rule_id: 'DEBUG_STATEMENT' }));
    expect(finding.agent).toBe('Deterministic Rule Engine');
  });

  it('falls back to n/a when there is no file path', () => {
    const finding = toFinding(10, makeFinding({ file_path: null }));
    expect(finding.file).toBe('n/a');
  });

  it('falls back to 0 confidence when confidence is null', () => {
    const finding = toFinding(10, makeFinding({ confidence: null }));
    expect(finding.confidence).toBe(0);
  });

  it('carries the owning pull request id through as prId', () => {
    const finding = toFinding(99, makeFinding());
    expect(finding.prId).toBe(99);
  });

  it.each([
    ['AI_SECURITY', 'security'],
    ['AI_PERFORMANCE', 'performance'],
    ['AI_ARCHITECTURE', 'architecture'],
    ['AI_BUG', 'bug'],
    ['AI_CORRECTNESS', 'bug'],
    ['AI_MAINTAINABILITY', 'quality'],
  ] as const)('maps AI rule id %s to category %s', (ruleId, category) => {
    const finding = toFinding(10, makeFinding({ rule_id: ruleId }));
    expect(finding.category).toBe(category);
  });

  it('falls back to quality for a deterministic (non-AI_) rule id', () => {
    const finding = toFinding(10, makeFinding({ rule_id: 'DEBUG_STATEMENT' }));
    expect(finding.category).toBe('quality');
  });

  it('falls back to quality when there is no rule id at all', () => {
    const finding = toFinding(10, makeFinding({ rule_id: null }));
    expect(finding.category).toBe('quality');
  });
});

describe('toDiffFile', () => {
  function makeChangedFile(overrides: Partial<ApiChangedFile> = {}): ApiChangedFile {
    return {
      id: 1,
      pull_request_id: 10,
      github_file_sha: null,
      filename: 'app/main.py',
      previous_filename: null,
      status: 'modified',
      additions: 2,
      deletions: 1,
      changes: 3,
      blob_url: null,
      raw_url: null,
      patch: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
      ...overrides,
    };
  }

  it('returns no lines when the patch is null', () => {
    const diffFile = toDiffFile(makeChangedFile({ patch: null }));
    expect(diffFile.lines).toEqual([]);
  });

  it('parses a unified diff patch into added/removed/context lines with correct line numbers', () => {
    const patch = [
      '@@ -1,3 +1,4 @@',
      ' unchanged line',
      '-removed line',
      '+added line one',
      '+added line two',
      ' trailing context',
    ].join('\n');

    const diffFile = toDiffFile(makeChangedFile({ patch }));

    expect(diffFile.lines).toEqual([
      { type: 'context', oldLineNumber: 1, newLineNumber: 1, content: 'unchanged line' },
      { type: 'removed', oldLineNumber: 2, content: 'removed line' },
      { type: 'added', newLineNumber: 2, content: 'added line one' },
      { type: 'added', newLineNumber: 3, content: 'added line two' },
      { type: 'context', oldLineNumber: 3, newLineNumber: 4, content: 'trailing context' },
    ]);
  });

  it('ignores file header and no-newline marker lines', () => {
    const patch = ['--- a/app/main.py', '+++ b/app/main.py', '@@ -1,1 +1,1 @@', '+added', '\\ No newline at end of file'].join(
      '\n',
    );

    const diffFile = toDiffFile(makeChangedFile({ patch }));

    expect(diffFile.lines).toEqual([{ type: 'added', newLineNumber: 1, content: 'added' }]);
  });
});
