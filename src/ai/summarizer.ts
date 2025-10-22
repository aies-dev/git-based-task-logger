import { WorkReport, WorkSession, TaskGroup, AIProvider, SummaryOptions, Config } from '../types';
import { ClaudeCliProvider } from './providers/claude-cli';
import { CodexCliProvider } from './providers/codex-cli';
import { GeminiCliProvider } from './providers/gemini-cli';
import { AnthropicProvider } from './providers/anthropic';
import { OpenAIProvider } from './providers/openai';
import { OllamaProvider } from './providers/ollama';
import { groupCommitsIntoTasks } from './task-grouper';

/**
 * Select and initialize appropriate AI provider
 */
export async function selectAIProvider(
  preferredProvider?: string,
  config?: Config
): Promise<AIProvider | null> {
  const providers: AIProvider[] = [];

  // Priority order for auto-detect:
  // 1. CLI tools (no API key needed, easy to use)
  // 2. API services (requires API key)
  // 3. Local services (Ollama)

  if (preferredProvider === 'claude' || preferredProvider === 'auto') {
    providers.push(new ClaudeCliProvider());
  }

  if (preferredProvider === 'codex' || preferredProvider === 'auto') {
    providers.push(new CodexCliProvider());
  }

  if (preferredProvider === 'gemini' || preferredProvider === 'auto') {
    providers.push(new GeminiCliProvider());
  }

  if (preferredProvider === 'anthropic' || preferredProvider === 'auto') {
    providers.push(new AnthropicProvider(config?.apiKeys?.anthropic));
  }

  if (preferredProvider === 'openai' || preferredProvider === 'auto') {
    providers.push(new OpenAIProvider(config?.apiKeys?.openai));
  }

  if (preferredProvider === 'ollama' || preferredProvider === 'auto') {
    providers.push(new OllamaProvider());
  }

  // Find first available provider
  for (const provider of providers) {
    if (await provider.isAvailable()) {
      console.error(`Using AI provider: ${provider.name}`);
      return provider;
    }
  }

  return null;
}

/**
 * Generate AI summaries for work report
 */
export async function generateSummaries(
  report: WorkReport,
  options: SummaryOptions,
  aiProvider: AIProvider
): Promise<WorkReport> {
  const enhancedReport = { ...report };

  try {
    // 1. Generate task groups
    if (options.includeTaskGroups) {
      console.error('Generating task groups...');
      enhancedReport.taskGroups = await groupCommitsIntoTasks(report.commits, aiProvider);

      // Generate summary for each task group
      for (const task of enhancedReport.taskGroups) {
        const commitsText = task.commits
          .map((c, i) => `${i + 1}. [${c.hash.substring(0, 7)}] ${c.message}`)
          .join('\n');

        const prompt = `以下のコミット群について、このタスクで何を行ったかを1-2文で簡潔に要約してください。\n\nコミット:\n`;
        task.summary = await aiProvider.generateSummary(prompt, commitsText);
      }
    }

    // 2. Generate session summaries
    if (options.includeSessionSummaries) {
      console.error('Generating session summaries...');
      for (const session of enhancedReport.sessions) {
        const commitsText = session.commits
          .map((c, i) => `${i + 1}. [${c.hash.substring(0, 7)}] ${c.message}`)
          .join('\n');

        const prompt = `以下の作業セッションのコミット履歴から、このセッションで何を行ったかを1-2文で要約してください。\n\nコミット:\n`;
        session.summary = await aiProvider.generateSummary(prompt, commitsText);
      }
    }

    // 3. Generate overall summary
    if (options.includeOverallSummary) {
      console.error('Generating overall summary...');
      const allCommitsText = report.commits
        .map((c, i) => `${i + 1}. [${c.hash.substring(0, 7)}] ${c.message}`)
        .join('\n');

      const prompt = `あなたはGitコミット履歴から作業実績レポートを生成するアシスタントです。

以下のコミット履歴を分析して、その日に行った作業内容を簡潔にまとめてください。

【要件】
- 何のプロジェクト/機能に取り組んだかを明確に
- 主要な実装内容や修正内容を箇条書きで
- ビジネス的な価値や成果も含める
- 3-5文程度で簡潔に
- 日本語で出力

コミット履歴:\n`;

      enhancedReport.overallSummary = await aiProvider.generateSummary(prompt, allCommitsText);
    }

    return enhancedReport;
  } catch (error) {
    console.warn('Failed to generate AI summaries:', error);
    return report;
  }
}

/**
 * Main function to enhance report with AI summaries
 */
export async function enhanceReportWithAI(
  report: WorkReport,
  config?: Config,
  aiProviderName?: string
): Promise<WorkReport> {
  // Select AI provider
  const aiProvider = await selectAIProvider(aiProviderName || config?.aiProvider || 'auto', config);

  if (!aiProvider) {
    console.warn('No AI provider available. Skipping AI summary generation.');
    return report;
  }

  // Generate summaries
  const options: SummaryOptions = {
    includeOverallSummary: true,
    includeSessionSummaries: true,
    includeTaskGroups: true
  };

  return await generateSummaries(report, options, aiProvider);
}
