import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const localesDir = resolve(__dirname, '..', 'public', 'locales');

function loadLocale(lang: string): Record<string, unknown> {
  return JSON.parse(readFileSync(resolve(localesDir, lang, 'common.json'), 'utf8')) as Record<
    string,
    unknown
  >;
}

function collectKeys(obj: unknown, prefix = ''): string[] {
  if (Array.isArray(obj)) {
    return [`${prefix}[len=${obj.length}]`];
  }
  if (obj !== null && typeof obj === 'object') {
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      collectKeys(v, prefix ? `${prefix}.${k}` : k)
    );
  }
  return [prefix];
}

describe('i18n locale key parity (EN / KN / HI)', () => {
  const enKeys = collectKeys(loadLocale('en')).sort();
  const knKeys = collectKeys(loadLocale('kn')).sort();
  const hiKeys = collectKeys(loadLocale('hi')).sort();

  it('keeps Kannada keys and array lengths identical to English', () => {
    expect(knKeys).toEqual(enKeys);
  });

  it('keeps Hindi keys and array lengths identical to English', () => {
    expect(hiKeys).toEqual(enKeys);
  });
});
