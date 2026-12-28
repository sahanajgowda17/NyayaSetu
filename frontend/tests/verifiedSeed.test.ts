import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type {
  AdvocatePathwaysDataset,
  LegalAidOffice,
  LegalRight,
  LegalSource,
  ProblemCategory,
} from '../src/types/legal';

const seedDir = resolve(__dirname, '..', '..', 'data', 'verified-seed');

function readSeed<T>(name: string): T {
  return JSON.parse(readFileSync(resolve(seedDir, name), 'utf8')) as T;
}

describe('Verified legal seed data integrity', () => {
  const sources = readSeed<LegalSource[]>('legal-sources.json');
  const rights = readSeed<LegalRight[]>('legal-rights.json');
  const offices = readSeed<LegalAidOffice[]>('legal-aid-offices.json');
  const categories = readSeed<ProblemCategory[]>('problem-categories.json');

  const sourceIds = new Set(sources.map((s) => s.id));
  const rightSlugs = new Set(rights.map((r) => r.slug));

  it('uses HTTPS for every official source URL', () => {
    expect(sources.length).toBeGreaterThanOrEqual(5);
    for (const src of sources) {
      expect(src.url.startsWith('https://')).toBe(true);
    }
  });

  it('contains at least 12 core rights with EN/KN/HI content and valid sources', () => {
    expect(rights.length).toBeGreaterThanOrEqual(12);
    for (const right of rights) {
      expect(right.title.en.length).toBeGreaterThan(2);
      expect(right.title.kn.length).toBeGreaterThan(2);
      expect(right.title.hi.length).toBeGreaterThan(2);
      expect(right.documents.en.length).toBeGreaterThan(0);
      expect(right.next_steps.en.length).toBeGreaterThan(0);
      expect(right.source_ids.length).toBeGreaterThan(0);
      for (const sid of right.source_ids) {
        expect(sourceIds.has(sid)).toBe(true);
      }
    }
  });

  it('does not contain fabricated placeholder phone numbers or addresses in legal aid offices', () => {
    const bannedPatterns = /123456|9876543210|555-|example\.com|lorem ipsum/i;
    for (const office of offices) {
      expect(sourceIds.has(office.source_id)).toBe(true);
      expect(['verified_portal_root', 'verified', 'needs_verification']).toContain(
        office.verification_status
      );
      if (office.phone) expect(office.phone).not.toMatch(bannedPatterns);
      if (office.address) expect(office.address).not.toMatch(bannedPatterns);
      if (office.email) expect(office.email).not.toMatch(bannedPatterns);
    }
  });

  it('maps every guided navigator problem category only to existing rights slugs', () => {
    expect(categories.length).toBeGreaterThanOrEqual(7);
    for (const cat of categories) {
      expect(cat.right_slugs.length).toBeGreaterThan(0);
      expect(cat.questions.length).toBeGreaterThan(0);
      for (const slug of cat.right_slugs) {
        expect(rightSlugs.has(slug)).toBe(true);
      }
    }
  });

  it('validates advocate pathways dataset uses only official HTTPS sources and no fake contacts', () => {
    const adv = readSeed<AdvocatePathwaysDataset>('advocate-pathways.json');
    expect(adv.pathways.length).toBeGreaterThanOrEqual(4);
    expect(adv.issue_mappings.length).toBeGreaterThanOrEqual(8);
    expect(adv.verification_checklist.length).toBe(7);

    const pathwayIds = new Set(adv.pathways.map((p) => p.id));
    for (const pw of adv.pathways) {
      expect(sourceIds.has(pw.source_id)).toBe(true);
      expect(pw.portal_url.startsWith('https://')).toBe(true);
      expect(pw.name.en.length).toBeGreaterThan(2);
      expect(pw.name.kn.length).toBeGreaterThan(2);
      expect(pw.name.hi.length).toBeGreaterThan(2);
    }
    for (const mapping of adv.issue_mappings) {
      expect(rightSlugs.has(mapping.right_slug)).toBe(true);
      expect(mapping.official_url.startsWith('https://')).toBe(true);
      for (const pid of mapping.pathway_ids) {
        expect(pathwayIds.has(pid)).toBe(true);
      }
    }
  });
});
