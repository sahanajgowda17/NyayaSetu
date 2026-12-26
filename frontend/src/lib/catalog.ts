export interface RightSummaryItem {
  slug: string;
  number: string;
  actRef: string;
  sourceName: string;
  sourceUrl: string;
  lastVerified: string;
  status: 'foundation_scope' | 'verified';
}

export const CORE_RIGHTS: RightSummaryItem[] = [
  {
    slug: 'rti',
    number: '01',
    actRef: 'Right to Information Act, 2005',
    sourceName: 'India Code',
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastVerified: 'Scheduled (Phase 2)',
    status: 'foundation_scope',
  },
  {
    slug: 'labour',
    number: '02',
    actRef: 'Labour & Wage Protection Laws',
    sourceName: 'Ministry of Labour & Employment',
    sourceUrl: 'https://labour.gov.in/',
    lastVerified: 'Scheduled (Phase 2)',
    status: 'foundation_scope',
  },
  {
    slug: 'domestic-violence',
    number: '03',
    actRef: 'PWDVA, 2005',
    sourceName: 'India Code',
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastVerified: 'Scheduled (Phase 2)',
    status: 'foundation_scope',
  },
  {
    slug: 'consumer',
    number: '04',
    actRef: 'Consumer Protection Act, 2019',
    sourceName: 'India Code',
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastVerified: 'Scheduled (Phase 2)',
    status: 'foundation_scope',
  },
  {
    slug: 'property-land',
    number: '05',
    actRef: 'Property & Land Records (Karnataka)',
    sourceName: 'KSLSA / Official State Portals',
    sourceUrl: 'https://kslsa.kar.nic.in/',
    lastVerified: 'Scheduled (Phase 2)',
    status: 'foundation_scope',
  },
  {
    slug: 'fundamental-rights',
    number: '06',
    actRef: 'Constitution of India, Part III',
    sourceName: 'India Code',
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastVerified: 'Scheduled (Phase 2)',
    status: 'foundation_scope',
  },
  {
    slug: 'free-legal-aid',
    number: '07',
    actRef: 'Article 39A & LSA Act, 1987',
    sourceName: 'NALSA',
    sourceUrl: 'https://nalsa.gov.in/',
    lastVerified: 'Scheduled (Phase 2)',
    status: 'foundation_scope',
  },
];

export interface HelplineRecord {
  id: string;
  number: string;
  nameKey: string;
  authority: string;
  sourceUrl: string;
  noteKey: string;
}

export const OFFICIAL_HELPLINES: HelplineRecord[] = [
  {
    id: 'nalsa',
    number: '15100',
    nameKey: 'helplines.nalsa',
    authority: 'National Legal Services Authority (NALSA)',
    sourceUrl: 'https://nalsa.gov.in/',
    noteKey: 'helplines.verifyNote',
  },
  {
    id: 'emergency',
    number: '112',
    nameKey: 'helplines.emergency',
    authority: 'Emergency Response Support System (ERSS)',
    sourceUrl: 'https://112.gov.in/',
    noteKey: 'helplines.verifyNote',
  },
  {
    id: 'women',
    number: '181',
    nameKey: 'helplines.women',
    authority: 'Women Helpline (Verify State Availability)',
    sourceUrl: 'https://wcd.nic.in/',
    noteKey: 'helplines.verifyNote',
  },
  {
    id: 'cyber',
    number: '1930',
    nameKey: 'helplines.cyber',
    authority: 'National Cyber Crime Reporting Portal',
    sourceUrl: 'https://cybercrime.gov.in/',
    noteKey: 'helplines.verifyNote',
  },
  {
    id: 'senior',
    number: '14567',
    nameKey: 'helplines.senior',
    authority: 'Elder Line (Senior Citizen Helpline)',
    sourceUrl: 'https://socialjustice.gov.in/',
    noteKey: 'helplines.verifyNote',
  },
];

export interface OfficialPortalLink {
  label: string;
  description: string;
  url: string;
}

export const OFFICIAL_PORTALS: OfficialPortalLink[] = [
  {
    label: 'NALSA',
    description: 'National Legal Services Authority',
    url: 'https://nalsa.gov.in/',
  },
  {
    label: 'KSLSA',
    description: 'Karnataka State Legal Services Authority',
    url: 'https://kslsa.kar.nic.in/',
  },
  {
    label: 'India Code',
    description: 'Digital Repository of Indian Acts',
    url: 'https://www.indiacode.nic.in/',
  },
  {
    label: 'eCourts India',
    description: 'Case Status & Court Services',
    url: 'https://ecourts.gov.in/',
  },
  {
    label: 'Cyber Crime Portal',
    description: 'National Cyber Crime Reporting',
    url: 'https://cybercrime.gov.in/',
  },
];
