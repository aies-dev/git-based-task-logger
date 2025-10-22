import { Config } from './types';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Default configuration
 */
export const DEFAULT_CONFIG: Config = {
  timeoutMinutes: 120,
  minSessionMinutes: 5,
  maxSessionMinutes: 240,
  defaultLastCommitDuration: 30,
};

/**
 * Load configuration from file
 * @param configPath Path to config file (optional)
 * @returns Merged configuration
 */
export function loadConfig(configPath?: string): Config {
  const config = { ...DEFAULT_CONFIG };

  // Try to load from specified path or default locations
  const searchPaths: string[] = [];

  if (configPath) {
    searchPaths.push(configPath);
  }

  // Add default search paths
  searchPaths.push(
    path.join(process.cwd(), '.git-task-logger.json'),
    path.join(process.env.HOME || process.env.USERPROFILE || '', '.git-task-logger.json')
  );

  for (const filePath of searchPaths) {
    try {
      if (fs.existsSync(filePath)) {
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const userConfig = JSON.parse(fileContent);
        Object.assign(config, userConfig);
        break;
      }
    } catch (error) {
      // Ignore errors and continue with next path
      console.warn(`Warning: Failed to load config from ${filePath}`);
    }
  }

  return config;
}

/**
 * Merge CLI options into configuration
 * @param config Base configuration
 * @param options CLI options
 * @returns Merged configuration
 */
export function mergeCliOptions(
  config: Config,
  options: { timeout?: number; minSession?: number; maxSession?: number }
): Config {
  return {
    ...config,
    timeoutMinutes: options.timeout ?? config.timeoutMinutes,
    minSessionMinutes: options.minSession ?? config.minSessionMinutes,
    maxSessionMinutes: options.maxSession ?? config.maxSessionMinutes,
  };
}
