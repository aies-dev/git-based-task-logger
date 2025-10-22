/**
 * Git commit information
 */
export interface GitCommit {
  hash: string;
  message: string;
  author: string;
  date: Date;
  stats: CommitStats;
}

/**
 * Commit statistics (files changed, lines added/deleted)
 */
export interface CommitStats {
  filesChanged: number;
  insertions: number;
  deletions: number;
}

/**
 * Work session derived from commits
 */
export interface WorkSession {
  startTime: Date;
  endTime: Date;
  durationMinutes: number;
  commits: GitCommit[];
}

/**
 * Analysis result of work activities
 */
export interface WorkReport {
  period: {
    from: Date;
    to: Date;
  };
  sessions: WorkSession[];
  totalDurationMinutes: number;
  totalCommits: number;
  totalFilesChanged: number;
  totalInsertions: number;
  totalDeletions: number;
  commits: GitCommit[];
}

/**
 * CLI options
 */
export interface CliOptions {
  today?: boolean;
  yesterday?: boolean;
  thisWeek?: boolean;
  lastWeek?: boolean;
  from?: string;
  to?: string;
  days?: number;
  format: 'markdown' | 'json' | 'csv';
  repo?: string;
  config?: string;
  timeout?: number;
  minSession?: number;
  maxSession?: number;
}

/**
 * Configuration for work time estimation
 */
export interface Config {
  /** Maximum time gap between commits to consider them in the same session (minutes) */
  timeoutMinutes: number;
  /** Minimum session duration (minutes) */
  minSessionMinutes: number;
  /** Maximum session duration (minutes) */
  maxSessionMinutes: number;
  /** Default duration to add after the last commit (minutes) */
  defaultLastCommitDuration: number;
}

/**
 * Date range for filtering commits
 */
export interface DateRange {
  from: Date;
  to: Date;
}
