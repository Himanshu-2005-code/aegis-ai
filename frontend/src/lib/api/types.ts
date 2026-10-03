export type ApiHealthResponse = {
  status: string;
};

export type ApiRepository = {
  id: number;
  github_id: number | null;
  owner: string;
  name: string;
  full_name: string;
  url: string;
  default_branch: string;
  language: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

export type ApiRepositoryCreate = {
  github_id?: number | null;
  owner: string;
  name: string;
  full_name: string;
  url: string;
  default_branch?: string;
  language?: string | null;
  status?: string;
};

export type ApiPullRequest = {
  id: number;
  repository_id: number;
  number: number;
  title: string;
  description: string | null;
  author: string;
  source_branch: string;
  target_branch: string;
  state: string;
  github_url: string | null;
  github_created_at: string | null;
  github_updated_at: string | null;
  changed_files: number;
  additions: number;
  deletions: number;
  created_at: string;
  updated_at: string;
};

export type ApiChangedFile = {
  id: number;
  pull_request_id: number;
  github_file_sha: string | null;
  filename: string;
  previous_filename: string | null;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  blob_url: string | null;
  raw_url: string | null;
  patch: string | null;
  created_at: string;
  updated_at: string;
};

export type ApiPullRequestDiff = {
  pull_request_id: number;
  files: ApiChangedFile[];
};

export type ApiRepositorySync = {
  repository_id: number;
  pull_requests_synced: number;
  files_synced: number;
  status: string;
};

export type ApiPullRequestCreate = {
  number: number;
  title: string;
  description?: string | null;
  author: string;
  source_branch: string;
  target_branch: string;
  state?: string;
  changed_files?: number;
  additions?: number;
  deletions?: number;
};

export type ApiAnalysisSummary = {
  changed_file_count?: number;
  files_with_patches?: number;
  files_missing_patches?: number;
  additions?: number;
  deletions?: number;
  files_analyzed?: number;
  added_lines?: number;
  finding_count?: number;
  severity_counts?: {
    low?: number;
    medium?: number;
    high?: number;
    critical?: number;
    info?: number;
  };
  ai_status?: string;
};

export type ApiAnalysisRun = {
  id: number;
  pull_request_id: number;
  status: string;
  score: number | null;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  summary: ApiAnalysisSummary | null;
  analyzed_head_sha: string | null;
  github_review_status: string;
  github_review_id: number | null;
  github_review_published_at: string | null;
  github_review_error: string | null;
  created_at: string;
};

export type ApiGitHubReviewPublish = {
  analysis_id: number;
  status: string;
  github_review_id: number | null;
  published_at: string | null;
  comments_published: number;
  findings_skipped: number;
};

export type ApiAnalysisContext = {
  analysis_id: number;
  repository: {
    id: number;
    github_id: number | null;
    owner: string;
    name: string;
    full_name: string;
    url: string;
    default_branch: string;
    language: string | null;
  };
  pull_request: {
    id: number;
    number: number;
    title: string;
    body: string | null;
    state: string;
    author: string;
    source_branch: string;
    target_branch: string;
    github_url: string | null;
    additions: number;
    deletions: number;
    changed_files: number;
    synchronized_at: string;
  };
  changed_files: Array<{
    filename: string;
    previous_filename: string | null;
    status: string;
    additions: number;
    deletions: number;
    changes: number;
    patch: string;
    github_file_sha: string | null;
  }>;
  diff_summary: {
    changed_file_count: number;
    files_with_patches: number;
    files_missing_patches: number;
    additions: number;
    deletions: number;
  };
};

export type ApiFindingUpdate = {
  status: 'open' | 'resolved' | 'dismissed';
};

export type ApiFinding = {
  id: number;
  analysis_run_id: number;
  severity: string;
  status: string;
  title: string;
  description: string;
  file_path: string | null;
  line_number: number | null;
  rule_id: string | null;
  confidence: number | null;
  created_at: string;
};

export type ApiAnalysisComparison = {
  baseline_analysis_id: number;
  current_analysis_id: number;
  new_findings: ApiFinding[];
  resolved_findings: ApiFinding[];
  persisted_findings: ApiFinding[];
};

export type Repository = ApiRepository;
export type PullRequest = ApiPullRequest;
export type AnalysisRun = ApiAnalysisRun;
export type Finding = ApiFinding;

export type ApiUser = {
  id: number;
  username: string;
  email: string;
  avatar_url: string | null;
  credits_balance: number;
  created_at: string;
};

export type ApiCreditPackage = {
  id: string;
  label: string;
  credits: number;
  amount_paise: number;
};

export type ApiCreditOrder = {
  id: number;
  package_id: string;
  credits: number;
  amount_paise: number;
  currency: string;
  razorpay_order_id: string;
  status: string;
  created_at: string;
  paid_at: string | null;
};

export type ApiCreateOrderResponse = ApiCreditOrder & {
  razorpay_key_id: string;
};

export type RazorpayPaymentResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export type ApiCreditTransaction = {
  id: number;
  amount: number;
  reason: string;
  reference: string | null;
  balance_after: number;
  created_at: string;
};
