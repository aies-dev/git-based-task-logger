import { execSync } from 'child_process';
import { GitCommit, CommitStats, DateRange } from './types';

/**
 * Get git commits within a date range
 * @param repoPath Repository path
 * @param dateRange Date range to filter commits
 * @returns Array of commits
 */
export function getCommits(repoPath: string, dateRange: DateRange): GitCommit[] {
  try {
    // Format: hash|author|date|subject
    const format = '--pretty=format:%H|%an|%aI|%s';
    const since = `--since="${dateRange.from.toISOString()}"`;
    const until = `--until="${dateRange.to.toISOString()}"`;

    const command = `git -C "${repoPath}" log ${format} ${since} ${until}`;
    const output = execSync(command, { encoding: 'utf-8' });

    if (!output.trim()) {
      return [];
    }

    const commits: GitCommit[] = [];
    const lines = output.trim().split('\n');

    for (const line of lines) {
      const [hash, author, dateStr, message] = line.split('|');

      // Get stats for this commit
      const stats = getCommitStats(repoPath, hash);

      commits.push({
        hash,
        author,
        date: new Date(dateStr),
        message: message || '(no message)',
        stats,
      });
    }

    // Sort by date ascending (oldest first)
    commits.sort((a, b) => a.date.getTime() - b.date.getTime());

    return commits;
  } catch (error) {
    throw new Error(`Failed to get git commits: ${error}`);
  }
}

/**
 * Get statistics for a specific commit
 * @param repoPath Repository path
 * @param hash Commit hash
 * @returns Commit statistics
 */
function getCommitStats(repoPath: string, hash: string): CommitStats {
  try {
    const command = `git -C "${repoPath}" show --stat --format="" ${hash}`;
    const output = execSync(command, { encoding: 'utf-8' });

    // Parse the summary line like: "3 files changed, 45 insertions(+), 12 deletions(-)"
    const match = output.match(/(\d+)\s+files?\s+changed(?:,\s+(\d+)\s+insertions?\(\+\))?(?:,\s+(\d+)\s+deletions?\(-\))?/);

    if (match) {
      return {
        filesChanged: parseInt(match[1]) || 0,
        insertions: parseInt(match[2]) || 0,
        deletions: parseInt(match[3]) || 0,
      };
    }

    return {
      filesChanged: 0,
      insertions: 0,
      deletions: 0,
    };
  } catch (error) {
    return {
      filesChanged: 0,
      insertions: 0,
      deletions: 0,
    };
  }
}

/**
 * Check if a directory is a git repository
 * @param repoPath Path to check
 * @returns True if it's a git repository
 */
export function isGitRepository(repoPath: string): boolean {
  try {
    execSync(`git -C "${repoPath}" rev-parse --git-dir`, {
      encoding: 'utf-8',
      stdio: 'pipe'
    });
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Get the current user's git author name
 * @param repoPath Repository path
 * @returns Author name or undefined
 */
export function getCurrentAuthor(repoPath: string): string | undefined {
  try {
    const author = execSync(`git -C "${repoPath}" config user.name`, {
      encoding: 'utf-8',
    }).trim();
    return author || undefined;
  } catch (error) {
    return undefined;
  }
}
