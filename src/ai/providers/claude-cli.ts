import { BaseAIProvider } from './base';
import { execFileSync } from 'child_process';

/**
 * Claude CLI provider
 * Uses the installed 'claude' command
 */
export class ClaudeCliProvider extends BaseAIProvider {
  name = 'Claude CLI';

  /**
   * Check if claude CLI is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      execFileSync('which', ['claude'], {
        encoding: 'utf-8',
        stdio: 'pipe'
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate summary using claude CLI
   */
  async generateSummary(prompt: string, context: string): Promise<string> {
    try {
      const fullPrompt = `${prompt}\n\n${context}`;

      // Execute claude command with prompt via stdin
      const result = execFileSync('claude', [], {
        input: fullPrompt,
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
        stdio: ['pipe', 'pipe', 'pipe']
      });

      return result.trim();
    } catch (error) {
      throw new Error(`Claude CLI summary generation failed: ${error}`);
    }
  }
}
