import { WorkReport } from '../types';

/**
 * Format work report as JSON
 * @param report Work report
 * @returns JSON string
 */
export function formatJson(report: WorkReport): string {
  return JSON.stringify(report, null, 2);
}
