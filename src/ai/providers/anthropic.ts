import { BaseAIProvider } from './base';

/**
 * Anthropic API provider
 */
export class AnthropicProvider extends BaseAIProvider {
  name = 'Anthropic Claude';
  private apiKey: string;

  constructor(apiKey?: string) {
    super();
    this.apiKey = apiKey || process.env.ANTHROPIC_API_KEY || '';
  }

  /**
   * Check if Anthropic API is available
   */
  async isAvailable(): Promise<boolean> {
    return this.apiKey.length > 0;
  }

  /**
   * Generate summary using Anthropic API
   */
  async generateSummary(prompt: string, context: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('Anthropic API key not found. Set ANTHROPIC_API_KEY environment variable.');
    }

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 1024,
          messages: [
            {
              role: 'user',
              content: `${prompt}\n\n${context}`
            }
          ]
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Anthropic API error: ${response.status} ${error}`);
      }

      const data = await response.json() as any;
      return data.content[0].text;
    } catch (error) {
      throw new Error(`Anthropic summary generation failed: ${error}`);
    }
  }
}
