export type LangCode = 'en' | 'kn' | 'hi';

export interface LocalizedText {
  en: string;
  kn: string;
  hi: string;
}

export interface LocalizedList {
  en: string[];
  kn: string[];
  hi: string[];
}

export interface LegalSource {
  id: string;
  authority: string;
  title: string;
  url: string;
  last_verified_at: string;
  verification_status: string;
}

export interface Taluk {
  code: string;
  name: LocalizedText;
}

export interface District {
  code: string;
  state_code: string;
  state_name: LocalizedText;
  name: LocalizedText;
  active_phase: 'initial_focus' | 'planned_expansion';
  taluks: Taluk[];
}

export interface LegalRight {
  slug: string;
  number: string;
  act_reference: string;
  provisions: string[];
  source_ids: string[];
  verification_status: 'verified_baseline' | 'needs_verification';
  last_verified_at: string;
  keywords: string[];
  title: LocalizedText;
  summary: LocalizedText;
  applies_to: LocalizedText;
  when_relevant: LocalizedText;
  examples: LocalizedList;
  next_steps: LocalizedList;
  documents: LocalizedList;
}

export interface LegalAidOffice {
  id: string;
  institution_type: 'NALSA' | 'KSLSA' | 'DLSA' | 'TLSC' | 'LOK_ADALAT';
  state_code: string;
  district_code: string;
  taluk_code: string | null;
  name: LocalizedText;
  coverage_note: LocalizedText;
  helpline: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  timings: string | null;
  lat: number | null;
  lng: number | null;
  source_id: string;
  verification_status: 'verified_portal_root' | 'verified' | 'needs_verification';
  last_verified_at: string | null;
  verification_note: LocalizedText;
}

export interface NavigatorQuestion {
  id: string;
  prompt: LocalizedText;
}

export interface ProblemCategory {
  id: string;
  label: LocalizedText;
  right_slugs: string[];
  urgent_safety_flag: boolean;
  questions: NavigatorQuestion[];
}

export function pickLang(text: LocalizedText, lang: string): string {
  if (lang === 'kn') return text.kn;
  if (lang === 'hi') return text.hi;
  return text.en;
}

export function pickLangList(list: LocalizedList, lang: string): string[] {
  if (lang === 'kn') return list.kn;
  if (lang === 'hi') return list.hi;
  return list.en;
}

export interface AdvocatePathway {
  id: string;
  category: 'free_legal_aid' | 'pro_bono';
  source_id: string;
  name: LocalizedText;
  summary: LocalizedText;
  vetting_note: LocalizedText;
  cost_label: LocalizedText;
  helpline: string | null;
  portal_url: string;
}

export interface AdvocateIssueMapping {
  id: string;
  label: LocalizedText;
  forum: LocalizedText;
  pathway_ids: string[];
  right_slug: string;
  official_url: string;
  official_label: string;
  helpline: string;
}

export interface AdvocateChecklistItem {
  id: string;
  title: LocalizedText;
  detail: LocalizedText;
  link_url: string | null;
  link_label: string | null;
}

export interface AdvocatePathwaysDataset {
  last_verified_at: string;
  pathways: AdvocatePathway[];
  issue_mappings: AdvocateIssueMapping[];
  section12_categories: LocalizedList;
  verification_checklist: AdvocateChecklistItem[];
}
