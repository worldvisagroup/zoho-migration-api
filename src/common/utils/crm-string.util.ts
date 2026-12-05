const PLACEHOLDER_STRINGS = new Set([
  '',
  '-none-',
  'null',
  'undefined',
  'n/a',
  'na',
  'not_applicable',
  '-',
  '--',
  '.',
  '..',
  '...',
  'nil',
  'none',
]);

const REPEATED_X_PATTERN = /^x{2,}$/i;

export interface SanitizeCrmStringOptions {
  rejectZero?: boolean;
}

/**
 * Sanitizes raw Zoho string values by trimming whitespace and discarding known
 * sentinel or placeholder strings (e.g. '-None-', 'N/A', 'NA', '-', '.', 'xxx').
 */
export function sanitizeCrmString(
  value: unknown,
  options: SanitizeCrmStringOptions = {},
): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  const lower = trimmed.toLowerCase();

  if (PLACEHOLDER_STRINGS.has(lower) || REPEATED_X_PATTERN.test(trimmed)) {
    return null;
  }

  if (options.rejectZero && trimmed === '0') {
    return null;
  }

  return trimmed;
}
