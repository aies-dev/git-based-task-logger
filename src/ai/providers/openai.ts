import { BaseAIProvider } from './base';

/**
 * OpenAI API provider
 */
export class OpenAIProvider extends BaseAIProvider {
  name = 'OpenAI';
  private apiKey: string;

  constructor(apiKey?: string) {
    super();
    this.apiKey = apiKey || process.env.OPENAI_API_KEY || '';
  }

  /**
   * Check if OpenAI API is available
   */
  async isAvailable(): Promise<boolean> {
    return this.apiKey.length > 0;
  }

  /**
   * Generate summary using OpenAI API
   */
  async generateSummary(prompt: string, context: string): Promise<string> {
    if (!this.apiKey) {
      throw new Error('OpenAI API key not found. Set OPENAI_API_KEY environment variable.');
    }

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4-turbo-preview',
          messages: [
            {
              role: 'user',
              content: `${prompt}\n\n${context}`
            }
          ],
          max_tokens: 1024
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`OpenAI API error: ${response.status} ${error}`);
      }

      const data = await response.json() as any;
      return data.choices[0].message.content;
    } catch (error) {
      throw new Error(`OpenAI summary generation failed: ${error}`);
    }
  }
}
