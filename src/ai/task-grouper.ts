import { GitCommit, TaskGroup } from '../types';
import { AIProvider } from '../types';

/**
 * Group commits into tasks using AI
 */
export async function groupCommitsIntoTasks(
  commits: GitCommit[],
  aiProvider: AIProvider
): Promise<TaskGroup[]> {
  if (commits.length === 0) {
    return [];
  }

  try {
    // Format commits for AI analysis
    const commitsText = commits
      .map((c, i) => `${i + 1}. [${c.hash.substring(0, 7)}] ${c.message}`)
      .join('\n');

    const prompt = createTaskGroupingPrompt();
    const response = await aiProvider.generateSummary(prompt, commitsText);

    // Parse AI response
    const taskGroups = parseTaskGroupingResponse(response, commits);

    return taskGroups;
  } catch (error) {
    console.warn('Failed to group commits with AI, using fallback grouping:', error);
    return fallbackGrouping(commits);
  }
}

/**
 * Create prompt for task grouping
 */
function createTaskGroupingPrompt(): string {
  return `以下のGitコミット履歴を分析して、関連するコミットをタスクごとにグループ化してください。

【要件】
- 関連性の高いコミット（同じ機能、同じバグ修正など）を同じタスクにまとめる
- 各タスクに分かりやすいタイトルをつける
- 各タスクの作業内容を1-2文で要約
- 必ずJSON配列で出力すること

【出力フォーマット】
\`\`\`json
[
  {
    "title": "機能Aの実装",
    "commitIndices": [0, 1, 2],
    "summary": "ユーザー認証機能の基本実装とテストを追加しました"
  },
  {
    "title": "バグ修正",
    "commitIndices": [3],
    "summary": "ログイン画面のバリデーション不具合を修正しました"
  }
]
\`\`\`

コミット履歴:`;
}

/**
 * Parse AI response and create task groups
 */
function parseTaskGroupingResponse(response: string, commits: GitCommit[]): TaskGroup[] {
  try {
    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/) || response.match(/```\s*([\s\S]*?)\s*```/);
    const jsonText = jsonMatch ? jsonMatch[1] : response;

    const parsed = JSON.parse(jsonText);

    if (!Array.isArray(parsed)) {
      throw new Error('Response is not an array');
    }

    return parsed.map((task, index) => {
      const taskCommits = (task.commitIndices || [])
        .filter((idx: number) => idx >= 0 && idx < commits.length)
        .map((idx: number) => commits[idx]);

      return {
        id: `task-${index + 1}`,
        title: task.title || `Task ${index + 1}`,
        commits: taskCommits,
        summary: task.summary
      };
    });
  } catch (error) {
    throw new Error(`Failed to parse task grouping response: ${error}`);
  }
}

/**
 * Fallback grouping when AI is not available
 * Groups commits by time proximity and message similarity
 */
function fallbackGrouping(commits: GitCommit[]): TaskGroup[] {
  const groups: TaskGroup[] = [];
  let currentGroup: GitCommit[] = [];
  let groupIndex = 0;

  for (let i = 0; i < commits.length; i++) {
    const commit = commits[i];

    if (currentGroup.length === 0) {
      currentGroup.push(commit);
    } else {
      const lastCommit = currentGroup[currentGroup.length - 1];
      const timeDiffMinutes = (commit.date.getTime() - lastCommit.date.getTime()) / 1000 / 60;

      // Group if commits are within 30 minutes or have similar messages
      const shouldGroup =
        timeDiffMinutes <= 30 ||
        areSimilarMessages(commit.message, lastCommit.message);

      if (shouldGroup) {
        currentGroup.push(commit);
      } else {
        // Save current group and start new one
        groups.push(createTaskGroupFromCommits(currentGroup, groupIndex++));
        currentGroup = [commit];
      }
    }
  }

  // Save last group
  if (currentGroup.length > 0) {
    groups.push(createTaskGroupFromCommits(currentGroup, groupIndex));
  }

  return groups;
}

/**
 * Create a task group from commits (without AI)
 */
function createTaskGroupFromCommits(commits: GitCommit[], index: number): TaskGroup {
  // Extract common keywords from commit messages
  const messages = commits.map(c => c.message.toLowerCase());
  const title = extractCommonTheme(commits.map(c => c.message)) || `Task ${index + 1}`;

  return {
    id: `task-${index + 1}`,
    title,
    commits,
    summary: `${commits.length}件のコミット: ${commits.map(c => c.message).join(', ').substring(0, 100)}...`
  };
}

/**
 * Check if two commit messages are similar
 */
function areSimilarMessages(msg1: string, msg2: string): boolean {
  const words1 = msg1.toLowerCase().split(/\s+/);
  const words2 = msg2.toLowerCase().split(/\s+/);

  // Simple similarity: check if they share significant words
  const common = words1.filter(w => words2.includes(w) && w.length > 3);
  return common.length >= 2;
}

/**
 * Extract common theme from commit messages
 */
function extractCommonTheme(messages: string[]): string {
  if (messages.length === 1) {
    return messages[0].substring(0, 50);
  }

  // Find common words
  const allWords = messages.map(m => m.toLowerCase().split(/\s+/));
  const wordCounts = new Map<string, number>();

  allWords.forEach(words => {
    words.forEach(word => {
      if (word.length > 3) {
        wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
      }
    });
  });

  // Find most common word
  let maxCount = 0;
  let commonWord = '';

  wordCounts.forEach((count, word) => {
    if (count > maxCount && count > 1) {
      maxCount = count;
      commonWord = word;
    }
  });

  return commonWord ? `${commonWord}関連の作業` : '作業セッション';
}
