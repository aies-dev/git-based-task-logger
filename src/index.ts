#!/usr/bin/env node

import { Command } from 'commander';
import dayjs from 'dayjs';
import * as path from 'path';
import { loadConfig, mergeCliOptions } from './config';
import { getCommits, isGitRepository } from './git';
import { analyzeCommits } from './analyzer';
import { formatMarkdown } from './formatters/markdown';
import { formatJson } from './formatters/json';
import { formatCsv } from './formatters/csv';
import { DateRange } from './types';
import { enhanceReportWithAI } from './ai/summarizer';

const program = new Command();

program
  .name('git-task-logger')
  .description('Generate work reports from Git commit history')
  .version('1.0.0');

program
  .option('--today', 'Show today\'s commits')
  .option('--yesterday', 'Show yesterday\'s commits')
  .option('--this-week', 'Show this week\'s commits')
  .option('--last-week', 'Show last week\'s commits')
  .option('--from <date>', 'Start date (YYYY-MM-DD)')
  .option('--to <date>', 'End date (YYYY-MM-DD)')
  .option('--days <number>', 'Number of days to look back', parseInt)
  .option('--format <type>', 'Output format: markdown, json, csv', 'markdown')
  .option('--repo <path>', 'Repository path', process.cwd())
  .option('--config <path>', 'Config file path')
  .option('--timeout <minutes>', 'Commit timeout in minutes', parseInt)
  .option('--min-session <minutes>', 'Minimum session duration in minutes', parseInt)
  .option('--max-session <minutes>', 'Maximum session duration in minutes', parseInt)
  .option('--ai-summary', 'Generate AI summaries of work (requires AI provider)')
  .option('--ai-provider <type>', 'AI provider: claude, codex, gemini, anthropic, openai, ollama, auto', 'auto')
  .action(async (options) => {
    try {
      // Validate repository
      const repoPath = path.resolve(options.repo);
      if (!isGitRepository(repoPath)) {
        console.error(`Error: ${repoPath} is not a git repository`);
        process.exit(1);
      }

      // Load configuration
      let config = loadConfig(options.config);
      config = mergeCliOptions(config, {
        timeout: options.timeout,
        minSession: options.minSession,
        maxSession: options.maxSession,
      });

      // Determine date range
      const dateRange = parseDateRange(options);

      // Get commits
      const commits = getCommits(repoPath, dateRange);

      if (commits.length === 0) {
        console.log('No commits found in the specified period.');
        return;
      }

      // Analyze commits
      let report = analyzeCommits(commits, config, dateRange);

      // Generate AI summaries if requested
      if (options.aiSummary) {
        report = await enhanceReportWithAI(report, config, options.aiProvider);
      }

      // Format output
      let output: string;
      switch (options.format.toLowerCase()) {
        case 'json':
          output = formatJson(report);
          break;
        case 'csv':
          output = formatCsv(report);
          break;
        case 'markdown':
        default:
          output = formatMarkdown(report);
          break;
      }

      console.log(output);
    } catch (error) {
      console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
  });

/**
 * Parse date range from CLI options
 */
function parseDateRange(options: any): DateRange {
  const now = dayjs();

  // Today (default)
  if (options.today || (!options.yesterday && !options.thisWeek && !options.lastWeek && !options.from && !options.days)) {
    return {
      from: now.startOf('day').toDate(),
      to: now.endOf('day').toDate(),
    };
  }

  // Yesterday
  if (options.yesterday) {
    const yesterday = now.subtract(1, 'day');
    return {
      from: yesterday.startOf('day').toDate(),
      to: yesterday.endOf('day').toDate(),
    };
  }

  // This week
  if (options.thisWeek) {
    return {
      from: now.startOf('week').toDate(),
      to: now.endOf('week').toDate(),
    };
  }

  // Last week
  if (options.lastWeek) {
    const lastWeek = now.subtract(1, 'week');
    return {
      from: lastWeek.startOf('week').toDate(),
      to: lastWeek.endOf('week').toDate(),
    };
  }

  // Days back
  if (options.days) {
    return {
      from: now.subtract(options.days, 'day').startOf('day').toDate(),
      to: now.endOf('day').toDate(),
    };
  }

  // Custom range
  if (options.from && options.to) {
    return {
      from: dayjs(options.from).startOf('day').toDate(),
      to: dayjs(options.to).endOf('day').toDate(),
    };
  }

  if (options.from) {
    return {
      from: dayjs(options.from).startOf('day').toDate(),
      to: now.endOf('day').toDate(),
    };
  }

  // Default to today
  return {
    from: now.startOf('day').toDate(),
    to: now.endOf('day').toDate(),
  };
}

program.parse();
