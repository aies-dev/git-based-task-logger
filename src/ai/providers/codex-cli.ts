import { BaseAIProvider } from './base';
import { execFileSync } from 'child_process';

/**
 * Codex CLI provider
 * Uses the installed 'codex' command
 */
export class CodexCliProvider extends BaseAIProvider {
  name = 'Codex CLI';

  /**
   * Check if codex CLI is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      execFileSync('which', ['codex'], {
        encoding: 'utf-8',
        stdio: 'pipe'
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate summary using codex CLI
   */
  async generateSummary(prompt: string, context: string): Promise<string> {
    try {
      const fullPrompt = `${prompt}\n\n${context}`;

      // Execute codex command with prompt
      const result = execFileSync('codex', ['--prompt', fullPrompt], {
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
        stdio: ['pipe', 'pipe', 'pipe']
      });

      return result.trim();
    } catch (error) {
      throw new Error(`Codex CLI summary generation failed: ${error}`);
    }
  }
}
