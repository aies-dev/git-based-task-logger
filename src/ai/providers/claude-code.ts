import { BaseAIProvider } from './base';
import { execFileSync } from 'child_process';

/**
 * Claude Code (MCP) provider
 * Uses the MCP codex tool when running within Claude Code
 */
export class ClaudeCodeProvider extends BaseAIProvider {
  name = 'Claude Code (MCP)';

  /**
   * Check if Claude Code MCP is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      // Check if we're running in Claude Code environment
      // by checking for MCP codex tool availability
      const result = execFileSync('which', ['mcp'], {
        encoding: 'utf-8',
        stdio: 'pipe'
      });
      return result.trim().length > 0;
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate summary using MCP codex
   */
  async generateSummary(prompt: string, context: string): Promise<string> {
    try {
      // Use MCP codex to generate summary
      // Note: This is a simplified implementation
      // In a real scenario, we would use the MCP protocol properly

      const fullPrompt = `${prompt}\n\n${context}`;

      // For now, we'll use a simple approach
      // In production, this would interface with MCP properly
      const result = execFileSync('mcp', ['codex', '--prompt', fullPrompt], {
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024 // 10MB buffer
      });

      return result.trim();
    } catch (error) {
      throw new Error(`Claude Code MCP summary generation failed: ${error}`);
    }
  }
}
