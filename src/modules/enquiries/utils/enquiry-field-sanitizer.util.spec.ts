import { describe, expect, it } from 'vitest';
import {
  extractFacebookAdName,
  resolveSpouseEmails,
  sanitizeAndNormalizePhone,
  sanitizeAttributionString,
  sanitizeBoolean,
  sanitizeCrmString,
  sanitizeFbclid,
  sanitizeGclid,
  sanitizeMultiSelect,
  sanitizeNumber,
} from './enquiry-field-sanitizer.util.js';

describe('enquiry-field-sanitizer.util', () => {
  describe('sanitizeCrmString', () => {
    it('discards sentinel and placeholder strings', () => {
      expect(sanitizeCrmString(null)).toBeNull();
      expect(sanitizeCrmString(undefined)).toBeNull();
      expect(sanitizeCrmString('')).toBeNull();
      expect(sanitizeCrmString('   ')).toBeNull();
      expect(sanitizeCrmString('-None-')).toBeNull();
      expect(sanitizeCrmString('N/A')).toBeNull();
      expect(sanitizeCrmString('na')).toBeNull();
      expect(sanitizeCrmString('NOT_APPLICABLE')).toBeNull();
      expect(sanitizeCrmString('-')).toBeNull();
      expect(sanitizeCrmString('--')).toBeNull();
      expect(sanitizeCrmString('.')).toBeNull();
      expect(sanitizeCrmString('XXX')).toBeNull();
      expect(sanitizeCrmString('xxxxxx')).toBeNull();
      expect(sanitizeCrmString('0')).toBe('0');
      expect(sanitizeCrmString('0', { rejectZero: true })).toBeNull();
    });

    it('preserves and trims valid strings', () => {
      expect(sanitizeCrmString('  Masters Degree  ')).toBe('Masters Degree');
    });
  });

  describe('sanitizeGclid & sanitizeFbclid & sanitizeAttributionString', () => {
    it('discards UniqueGCLID and 0 from GCLID', () => {
      expect(sanitizeGclid('UniqueGCLID')).toBeNull();
      expect(sanitizeGclid('0')).toBeNull();
      expect(sanitizeGclid('Cj0KCQjw9-PNBhDfARIsABHN6')).toBe('Cj0KCQjw9-PNBhDfARIsABHN6');
    });

    it('discards literal fbclid, error strings, and IPv4 addresses from FBCLID', () => {
      expect(sanitizeFbclid('fbclid')).toBeNull();
      expect(sanitizeFbclid('Error fetching IP')).toBeNull();
      expect(sanitizeFbclid('103.127.164.105')).toBeNull();
      expect(sanitizeFbclid('PAZXh0bgNhZW0BMABh')).toBe('PAZXh0bgNhZW0BMABh');
    });

    it('discards unexpanded template strings from UTM/campaign fields', () => {
      expect(sanitizeAttributionString('{{campign.id}}')).toBeNull();
      expect(sanitizeAttributionString('NA')).toBeNull();
      expect(sanitizeAttributionString('Facebook')).toBe('Facebook');
    });
  });

  describe('extractFacebookAdName', () => {
    it('handles both lookup objects and plain strings', () => {
      expect(extractFacebookAdName({ name: 'Leslie Testimonial Ad' })).toBe(
        'Leslie Testimonial Ad',
      );
      expect(extractFacebookAdName({ id: '123456' })).toBe('123456');
      expect(extractFacebookAdName('Europe Campaign')).toBe('Europe Campaign');
      expect(extractFacebookAdName(null)).toBeNull();
    });
  });

  describe('sanitizeAndNormalizePhone', () => {
    it('rejects all-zero and placeholder phone strings and normalizes valid numbers', () => {
      expect(sanitizeAndNormalizePhone('000000000', 'IN')).toBeNull();
      expect(sanitizeAndNormalizePhone('0000000000', 'IN')).toBeNull();
      expect(sanitizeAndNormalizePhone('xxxxxx', 'IN')).toBeNull();
      expect(sanitizeAndNormalizePhone('164193000099643420', 'IN')).toBeNull();
      expect(sanitizeAndNormalizePhone('8088659101', 'IN')).toBe('+918088659101');
      expect(sanitizeAndNormalizePhone('+61402317993', null)).toBe('+61402317993');
    });
  });

  describe('sanitizeNumber & sanitizeBoolean & sanitizeMultiSelect', () => {
    it('preserves 0 and false', () => {
      expect(sanitizeNumber(0)).toBe(0);
      expect(sanitizeNumber(NaN)).toBeNull();
      expect(sanitizeBoolean(false)).toBe(false);
      expect(sanitizeBoolean(null)).toBeNull();
      expect(sanitizeMultiSelect([])).toEqual([]);
      expect(sanitizeMultiSelect(['English', '-None-', ''])).toEqual(['English']);
    });
  });

  describe('resolveSpouseEmails', () => {
    it('normalizes and deduplicates primary and secondary spouse emails', () => {
      expect(resolveSpouseEmails('Spouse@Example.com', 'spouse@example.com')).toEqual({
        email: 'spouse@example.com',
        secondaryEmail: null,
      });
      expect(resolveSpouseEmails('One@Example.com', 'Two@Example.com')).toEqual({
        email: 'one@example.com',
        secondaryEmail: 'two@example.com',
      });
      expect(resolveSpouseEmails(null, 'OnlySecondary@Example.com')).toEqual({
        email: null,
        secondaryEmail: 'onlysecondary@example.com',
      });
      expect(resolveSpouseEmails('invalid', null)).toEqual({
        email: null,
        secondaryEmail: null,
      });
    });
  });
});
