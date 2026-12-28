import type {
  AdvocatePathwaysDataset,
  District,
  LegalAidOffice,
  LegalRight,
  LegalSource,
  ProblemCategory,
} from '../types/legal';

/**
 * Externalized data loader.
 * Uses the Express REST API (/api/v1/*) when VITE_API_BASE_URL is configured
 * and reachable; falls back gracefully to static verified /data/*.json so the
 * public portal stays online even during backend maintenance.
 */
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';
const STATIC_BASE = `${import.meta.env.BASE_URL}data`;

async function fetchStaticJson<T>(fileName: string): Promise<T> {
  const version = typeof __BUILD_STAMP__ !== 'undefined' ? __BUILD_STAMP__ : 'dev';
  const response = await fetch(`${STATIC_BASE}/${fileName}?v=${version}`, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Unable to load verified dataset (${fileName}): HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

async function fetchApiList<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_BASE}/api/v1${endpoint}`, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`API HTTP ${response.status}`);
  }
  const body = (await response.json()) as { data: T };
  return body.data;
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

  if (API_BASE) {
    try {
      const [rights, sources, districts, offices, categories] = await Promise.all([
        fetchApiList<LegalRight[]>('/rights'),
        fetchApiList<LegalSource[]>('/sources'),
        fetchApiList<District[]>('/districts'),
        fetchApiList<LegalAidOffice[]>('/legal-aid'),
        fetchApiList<ProblemCategory[]>('/navigator/categories'),
      ]);
      cachedBundle = { rights, sources, districts, offices, categories };
      return cachedBundle;
    } catch {
      // Gracefully fall back to static verified JSON snapshot
    }
  }

  const [rights, sources, districts, offices, categories] = await Promise.all([
    fetchStaticJson<LegalRight[]>('legal-rights.json'),
    fetchStaticJson<LegalSource[]>('legal-sources.json'),
    fetchStaticJson<District[]>('districts.karnataka.json'),
    fetchStaticJson<LegalAidOffice[]>('legal-aid-offices.json'),
    fetchStaticJson<ProblemCategory[]>('problem-categories.json'),
  ]);
  cachedBundle = { rights, sources, districts, offices, categories };
  return cachedBundle;
}

let cachedAdvocatePathways: AdvocatePathwaysDataset | null = null;

export async function loadAdvocatePathways(): Promise<AdvocatePathwaysDataset> {
  if (cachedAdvocatePathways) return cachedAdvocatePathways;
  cachedAdvocatePathways = await fetchStaticJson<AdvocatePathwaysDataset>('advocate-pathways.json');
  return cachedAdvocatePathways;
}
