import { BaseAIProvider } from './base';
import { execFileSync } from 'child_process';

/**
 * Gemini CLI provider
 * Uses the installed 'gemini' command
 */
export class GeminiCliProvider extends BaseAIProvider {
  name = 'Gemini CLI';

  /**
   * Check if gemini CLI is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      execFileSync('which', ['gemini'], {
        encoding: 'utf-8',
        stdio: 'pipe'
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate summary using gemini CLI
   */
  async generateSummary(prompt: string, context: string): Promise<string> {
    try {
      const fullPrompt = `${prompt}\n\n${context}`;

      // Execute gemini command with prompt via stdin
      const result = execFileSync('gemini', [], {
        input: fullPrompt,
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024, // 10MB buffer
        stdio: ['pipe', 'pipe', 'pipe']
      });

      return result.trim();
    } catch (error) {
      throw new Error(`Gemini CLI summary generation failed: ${error}`);
    }
  }
}
