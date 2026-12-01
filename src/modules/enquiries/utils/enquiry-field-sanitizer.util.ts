import { normalizePhoneNumber, sanitizeEmail } from '../../../common/utils/index.js';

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
const TEMPLATE_VAR_PATTERN = /^\{\{.*\}\}$/;
const IPV4_PATTERN = /^\d{1,3}(?:\.\d{1,3}){3}$/;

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

/**
 * Sanitizes GCLID values, discarding placeholder tokens such as 'UniqueGCLID' and '0'.
 */
export function sanitizeGclid(value: unknown): string | null {
  const cleaned = sanitizeCrmString(value, { rejectZero: true });
  if (!cleaned) {
    return null;
  }
  if (cleaned.toLowerCase() === 'uniquegclid') {
    return null;
  }
  return cleaned;
}

/**
 * Sanitizes FBCLID values, discarding literal 'fbclid', IP addresses, and error strings.
 */
export function sanitizeFbclid(value: unknown): string | null {
  const cleaned = sanitizeCrmString(value, { rejectZero: true });
  if (!cleaned) {
    return null;
  }
  const lower = cleaned.toLowerCase();
  if (lower === 'fbclid' || lower === 'error fetching ip' || IPV4_PATTERN.test(cleaned)) {
    return null;
  }
  return cleaned;
}

/**
 * Sanitizes campaign/UTM attribution strings, discarding placeholders and unexpanded
 * template tokens like '{{campign.id}}'.
 */
export function sanitizeAttributionString(value: unknown): string | null {
  const cleaned = sanitizeCrmString(value, { rejectZero: true });
  if (!cleaned) {
    return null;
  }
  if (TEMPLATE_VAR_PATTERN.test(cleaned)) {
    return null;
  }
  return cleaned;
}

/**
 * Extracts Facebook Ad name from either a string or a Zoho lookup object ({ name, id }).
 */
export function extractFacebookAdName(value: unknown): string | null {
  if (typeof value === 'string') {
    return sanitizeAttributionString(value);
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (typeof obj['name'] === 'string') {
      return sanitizeAttributionString(obj['name']);
    }
    if (typeof obj['id'] === 'string') {
      return sanitizeAttributionString(obj['id']);
    }
  }
  return null;
}

/**
 * Guards against Zoho placeholder phones (e.g. '000000000', 'xxxxxx', 'NA') before
 * delegating to normalizePhoneNumber().
 */
export function sanitizeAndNormalizePhone(
  phoneRaw: unknown,
  countryCodeRaw?: string | null,
): string | null {
  const cleaned = sanitizeCrmString(phoneRaw, { rejectZero: true });
  if (!cleaned) {
    return null;
  }
  const digitsOnly = cleaned.replace(/\D/g, '');
  if (!digitsOnly || /^0+$/.test(digitsOnly)) {
    return null;
  }
  return normalizePhoneNumber(cleaned, null, countryCodeRaw ?? null);
}

/**
 * Sanitizes numeric CRM fields while preserving 0.
 */
export function sanitizeNumber(value: unknown): number | null {
  return typeof value === 'number' && !Number.isNaN(value) ? value : null;
}

/**
 * Sanitizes boolean CRM fields while preserving false.
 */
export function sanitizeBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null;
}

/**
 * Sanitizes multiselect picklist fields (string[] | string) while discarding placeholders.
 */
export function sanitizeMultiSelect(value: unknown): string[] | string | null {
  if (Array.isArray(value)) {
    return value
      .map(item => sanitizeCrmString(item))
      .filter((item): item is string => item !== null);
  }
  if (typeof value === 'string') {
    return sanitizeCrmString(value);
  }
  return null;
}

/**
 * Normalizes primary and secondary spouse emails, collapsing duplicates into primary only.
 */
export function resolveSpouseEmails(
  emailRaw?: string | null,
  secondaryEmailRaw?: string | null,
): { email: string | null; secondaryEmail: string | null } {
  const primary = sanitizeEmail(emailRaw) || null;
  const secondary = sanitizeEmail(secondaryEmailRaw) || null;

  if (primary && secondary) {
    return {
      email: primary,
      secondaryEmail: primary === secondary ? null : secondary,
    };
  }

  return {
    email: primary,
    secondaryEmail: secondary,
  };
}
