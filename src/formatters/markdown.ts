import { WorkReport } from '../types';
import { formatDuration } from '../analyzer';

/**
 * Format work report as Markdown
 * @param report Work report
 * @returns Markdown string
 */
export function formatMarkdown(report: WorkReport): string {
  const lines: string[] = [];

  // Header
  lines.push('# Work Report');
  lines.push('');
  lines.push(`**Period:** ${formatDate(report.period.from)} - ${formatDate(report.period.to)}`);
  lines.push('');

  // Overall AI Summary
  if (report.overallSummary) {
    lines.push('## 📊 Overall Summary (AI-Generated)');
    lines.push('');
    lines.push(report.overallSummary);
    lines.push('');
  }

  // Summary
  lines.push('## Summary');
  lines.push('');
  lines.push(`- **Total Work Time:** ${formatDuration(report.totalDurationMinutes)}`);
  lines.push(`- **Total Commits:** ${report.totalCommits}`);
  lines.push(`- **Files Changed:** ${report.totalFilesChanged}`);
  lines.push(`- **Lines Added:** ${report.totalInsertions}`);
  lines.push(`- **Lines Deleted:** ${report.totalDeletions}`);
  lines.push('');

  // Task Groups (AI-Generated)
  if (report.taskGroups && report.taskGroups.length > 0) {
    lines.push('## 📋 Tasks (AI-Grouped)');
    lines.push('');

    for (const task of report.taskGroups) {
      lines.push(`### ${task.title}`);
      lines.push('');

      if (task.summary) {
        lines.push(`**Summary:** ${task.summary}`);
        lines.push('');
      }

      lines.push(`**Commits:** ${task.commits.length}`);
      lines.push('');

      for (const commit of task.commits) {
        lines.push(`- \`${commit.hash.substring(0, 7)}\` ${commit.message}`);
      }
      lines.push('');
    }
  }

  // Sessions
  if (report.sessions.length > 0) {
    lines.push('## Work Sessions');
    lines.push('');

    for (let i = 0; i < report.sessions.length; i++) {
      const session = report.sessions[i];
      lines.push(`### Session ${i + 1}`);
      lines.push('');
      lines.push(`- **Time:** ${formatTime(session.startTime)} - ${formatTime(session.endTime)}`);
      lines.push(`- **Duration:** ${formatDuration(session.durationMinutes)}`);
      lines.push(`- **Commits:** ${session.commits.length}`);
      lines.push('');

      // AI Summary
      if (session.summary) {
        lines.push(`**Summary:** ${session.summary}`);
        lines.push('');
      }

      // Commit list
      lines.push('**Commits:**');
      lines.push('');
      for (const commit of session.commits) {
        lines.push(`- \`${commit.hash.substring(0, 7)}\` ${formatTime(commit.date)} - ${commit.message}`);
        if (commit.stats.filesChanged > 0) {
          lines.push(`  - ${commit.stats.filesChanged} files, +${commit.stats.insertions}/-${commit.stats.deletions} lines`);
        }
      }
      lines.push('');
    }
  }

  // All commits
  if (report.commits.length > 0) {
    lines.push('## All Commits');
    lines.push('');
    lines.push('| Time | Hash | Message | Files | +/- |');
    lines.push('|------|------|---------|-------|-----|');

    for (const commit of report.commits) {
      const time = formatTime(commit.date);
      const hash = commit.hash.substring(0, 7);
      const message = commit.message.substring(0, 50);
      const files = commit.stats.filesChanged;
      const changes = `+${commit.stats.insertions}/-${commit.stats.deletions}`;

      lines.push(`| ${time} | \`${hash}\` | ${message} | ${files} | ${changes} |`);
    }
  }

  return lines.join('\n');
}

/**
 * Format date as YYYY-MM-DD
 */
function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

/**
 * Format time as HH:MM
 */
function formatTime(date: Date): string {
  return date.toTimeString().split(' ')[0].substring(0, 5);
}
