import { WorkReport } from '../types';

/**
 * Format work report as CSV
 * @param report Work report
 * @returns CSV string
 */
export function formatCsv(report: WorkReport): string {
  const lines: string[] = [];

  // Header
  lines.push('Date,Time,Hash,Author,Message,Files Changed,Insertions,Deletions,Session,Session Duration (min)');

  // Group commits by session
  const commitToSession = new Map<string, { sessionIndex: number; sessionDuration: number }>();

  for (let i = 0; i < report.sessions.length; i++) {
    const session = report.sessions[i];
    for (const commit of session.commits) {
      commitToSession.set(commit.hash, {
        sessionIndex: i + 1,
        sessionDuration: session.durationMinutes,
      });
    }
  }

  // Data rows
  for (const commit of report.commits) {
    const date = commit.date.toISOString().split('T')[0];
    const time = commit.date.toTimeString().split(' ')[0].substring(0, 5);
    const hash = commit.hash.substring(0, 7);
    const author = escapeCsv(commit.author);
    const message = escapeCsv(commit.message);
    const files = commit.stats.filesChanged;
    const insertions = commit.stats.insertions;
    const deletions = commit.stats.deletions;

    const sessionInfo = commitToSession.get(commit.hash);
    const session = sessionInfo ? sessionInfo.sessionIndex : '';
    const sessionDuration = sessionInfo ? sessionInfo.sessionDuration : '';

    lines.push(
      `${date},${time},${hash},${author},${message},${files},${insertions},${deletions},${session},${sessionDuration}`
    );
  }

  // Summary row
  lines.push('');
  lines.push('Summary');
  lines.push(`Total Commits,${report.totalCommits}`);
  lines.push(`Total Work Time (min),${report.totalDurationMinutes}`);
  lines.push(`Total Files Changed,${report.totalFilesChanged}`);
  lines.push(`Total Insertions,${report.totalInsertions}`);
  lines.push(`Total Deletions,${report.totalDeletions}`);

  return lines.join('\n');
}

/**
 * Escape CSV field
 */
function escapeCsv(field: string): string {
  // If field contains comma, quote, or newline, wrap in quotes and escape quotes
  if (field.includes(',') || field.includes('"') || field.includes('\n')) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}
