import { AIProvider } from '../../types';

/**
 * Base class for AI providers
 */
export abstract class BaseAIProvider implements AIProvider {
  abstract name: string;

  /**
   * Check if this provider is available
   */
  abstract isAvailable(): Promise<boolean>;

  /**
   * Generate summary from prompt and context
   */
  abstract generateSummary(prompt: string, context: string): Promise<string>;

  /**
   * Create a prompt for overall summary
   */
  protected createOverallSummaryPrompt(commits: string): string {
    return `あなたはGitコミット履歴から作業実績レポートを生成するアシスタントです。

以下のコミット履歴を分析して、その日に行った作業内容を簡潔にまとめてください。

【要件】
- 何のプロジェクト/機能に取り組んだかを明確に
- 主要な実装内容や修正内容を箇条書きで
- ビジネス的な価値や成果も含める
- 2-4文程度で簡潔に

【コミット履歴】
${commits}

【フォーマット】
日本語で、レポート用の簡潔な文章で出力してください。`;
  }

  /**
   * Create a prompt for session summary
   */
  protected createSessionSummaryPrompt(commits: string): string {
    return `以下の作業セッションのコミット履歴から、このセッションで何を行ったかを1-2文で要約してください。

【コミット履歴】
${commits}

【要件】
- 具体的な作業内容を簡潔に
- 専門用語は適度に使用
- 日本語で出力

要約:`;
  }

  /**
   * Create a prompt for task grouping
   */
  protected createTaskGroupingPrompt(commits: string): string {
    return `以下のコミット履歴を分析して、関連するコミットをタスクごとにグループ化してください。

【コミット履歴】
${commits}

【要件】
- 関連性の高いコミットを同じタスクにまとめる
- 各タスクに分かりやすいタイトルをつける
- JSONフォーマットで出力

【出力フォーマット】
\`\`\`json
[
  {
    "id": "task-1",
    "title": "タスクのタイトル",
    "commitHashes": ["hash1", "hash2"],
    "summary": "このタスクで行った作業の要約"
  }
]
\`\`\`

JSON:`;
  }

  /**
   * Format commits for prompt context
   */
  protected formatCommitsForPrompt(commits: Array<{ hash: string; message: string; date: Date }>): string {
    return commits
      .map((c, i) => `${i + 1}. [${c.hash.substring(0, 7)}] ${c.message}`)
      .join('\n');
  }
}
