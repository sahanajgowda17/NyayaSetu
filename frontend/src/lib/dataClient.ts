import type {
  District,
  LegalAidOffice,
  LegalRight,
  LegalSource,
  ProblemCategory,
} from '../types/legal';

/**
 * Externalized data loader.
 * Phase 2 loads from /data/*.json (synced from data/verified-seed/).
 * Phase 3 simply swaps BASE_PATH to the Express REST API (/api/v1/*)
 * without rewriting UI components.
 */
const BASE_PATH = '/data';

async function fetchJson<T>(fileName: string): Promise<T> {
  const response = await fetch(`${BASE_PATH}/${fileName}`, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Unable to load verified dataset (${fileName}): HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

export interface LegalKnowledgeBundle {
  rights: LegalRight[];
  sources: LegalSource[];
  districts: District[];
  offices: LegalAidOffice[];
  categories: ProblemCategory[];
}

let cachedBundle: LegalKnowledgeBundle | null = null;

export async function loadLegalKnowledge(): Promise<LegalKnowledgeBundle> {
  if (cachedBundle) return cachedBundle;
  const [rights, sources, districts, offices, categories] = await Promise.all([
    fetchJson<LegalRight[]>('legal-rights.json'),
    fetchJson<LegalSource[]>('legal-sources.json'),
    fetchJson<District[]>('districts.karnataka.json'),
    fetchJson<LegalAidOffice[]>('legal-aid-offices.json'),
    fetchJson<ProblemCategory[]>('problem-categories.json'),
  ]);
  cachedBundle = { rights, sources, districts, offices, categories };
  return cachedBundle;
}
