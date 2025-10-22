import { GitCommit, WorkSession, WorkReport, Config, DateRange } from './types';

/**
 * Analyze commits and calculate work sessions
 * @param commits Array of git commits
 * @param config Configuration for analysis
 * @param dateRange Original date range for the report
 * @returns Work report
 */
export function analyzeCommits(
  commits: GitCommit[],
  config: Config,
  dateRange: DateRange
): WorkReport {
  const sessions = buildWorkSessions(commits, config);

  // Calculate totals
  const totalDurationMinutes = sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
  const totalCommits = commits.length;
  const totalFilesChanged = commits.reduce((sum, c) => sum + c.stats.filesChanged, 0);
  const totalInsertions = commits.reduce((sum, c) => sum + c.stats.insertions, 0);
  const totalDeletions = commits.reduce((sum, c) => sum + c.stats.deletions, 0);

  return {
    period: {
      from: dateRange.from,
      to: dateRange.to,
    },
    sessions,
    totalDurationMinutes,
    totalCommits,
    totalFilesChanged,
    totalInsertions,
    totalDeletions,
    commits,
  };
}

/**
 * Build work sessions from commits
 * @param commits Array of commits
 * @param config Configuration
 * @returns Array of work sessions
 */
function buildWorkSessions(commits: GitCommit[], config: Config): WorkSession[] {
  if (commits.length === 0) {
    return [];
  }

  const sessions: WorkSession[] = [];
  let currentSession: GitCommit[] = [];
  let sessionStartTime: Date | null = null;

  for (let i = 0; i < commits.length; i++) {
    const commit = commits[i];

    if (currentSession.length === 0) {
      // Start a new session
      currentSession.push(commit);
      sessionStartTime = commit.date;
    } else {
      const lastCommit = currentSession[currentSession.length - 1];
      const timeDiffMinutes = (commit.date.getTime() - lastCommit.date.getTime()) / 1000 / 60;

      if (timeDiffMinutes <= config.timeoutMinutes) {
        // Continue current session
        currentSession.push(commit);
      } else {
        // Close current session and start a new one
        sessions.push(createSession(currentSession, sessionStartTime!, config));
        currentSession = [commit];
        sessionStartTime = commit.date;
      }
    }
  }

  // Close the last session
  if (currentSession.length > 0 && sessionStartTime) {
    sessions.push(createSession(currentSession, sessionStartTime, config));
  }

  return sessions;
}

/**
 * Create a work session from commits
 * @param commits Commits in the session
 * @param startTime Session start time
 * @param config Configuration
 * @returns Work session
 */
function createSession(commits: GitCommit[], startTime: Date, config: Config): WorkSession {
  const lastCommit = commits[commits.length - 1];
  let duration: number;

  if (commits.length === 1) {
    // Single commit: use default duration
    duration = config.defaultLastCommitDuration;
  } else {
    // Multiple commits: calculate time from first to last commit, then add default duration
    duration = (lastCommit.date.getTime() - startTime.getTime()) / 1000 / 60;
    duration += config.defaultLastCommitDuration;
  }

  // Apply min/max constraints
  duration = Math.max(config.minSessionMinutes, duration);
  duration = Math.min(config.maxSessionMinutes, duration);

  const endTime = new Date(startTime.getTime() + duration * 60 * 1000);

  return {
    startTime,
    endTime,
    durationMinutes: Math.round(duration),
    commits,
  };
}

/**
 * Format duration as human-readable string
 * @param minutes Duration in minutes
 * @returns Formatted string (e.g., "2h 30m")
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);

  if (hours === 0) {
    return `${mins}m`;
  } else if (mins === 0) {
    return `${hours}h`;
  } else {
    return `${hours}h ${mins}m`;
  }
}
