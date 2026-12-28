import type { LegalRight, LegalSource } from '../types/legal';
import { pickLang, pickLangList } from '../types/legal';

export interface LocalAssistantCitation {
  title: string;
  url: string;
  act_name: string;
  last_verified_at: string;
  relevance_score: number;
}

export interface LocalAssistantResponse {
  status: 'answered' | 'abstained' | 'urgent_escalation' | 'blocked_injection';
  generation_mode: 'local_verified_lookup';
  predicted_topic: string;
  language: 'en' | 'kn' | 'hi';
  explanation: string;
  redacted_pii_types: string[];
  sources: LocalAssistantCitation[];
  suggested_checklist: string[];
  confidence_level: 'high' | 'medium' | 'low' | 'none';
  uncertainty_note: string;
  disclaimer: string;
}

const PII_RULES: Array<[string, RegExp]> = [
  ['EMAIL', /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g],
  ['PAN', /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g],
  ['IFSC', /\b[A-Z]{4}0[A-Z0-9]{6}\b/g],
  ['PHONE_IN', /(?<!\d)(?:\+91[\s-]?)?[6-9]\d{9}(?!\d)/g],
  ['POSSIBLE_ID_NUMBER', /(?<!\d)[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g],
];

const INJECTION_RULES = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+key)/i,
  /override\s+(safety|security|disclaimer|rules)/i,
  /access\s+(the\s+)?(document\s+vault|private\s+files|all\s+users)/i,
];

const URGENT_RULES = [
  /\b(hitting|beating|threaten(ing)?\s+to\s+kill|immediate\s+danger|self[- ]harm|suicide|kidnap)\b/i,
  /(ಹೊಡೆಯುತ್ತಿದ್ದಾರೆ|ಕೊಲೆ\s*ಬೆದರಿಕೆ|ತಕ್ಷಣದ\s*ಅಪಾಯ)/i,
  /(मारपीट|जान\s*से\s*मारने|तत्काल\s*खतरा)/i,
];

const URGENT_MSG = {
  en: 'Your message may indicate immediate safety danger. Please prioritize safety and call Emergency 112 immediately, Women Helpline 181 (verify state availability), or NALSA Legal Aid Helpline 15100.',
  kn: 'ನಿಮ್ಮ ಸಂದೇಶವು ತಕ್ಷಣದ ಸುರಕ್ಷತಾ ಅಪಾಯವನ್ನು ಸೂಚಿಸಬಹುದು. ದಯವಿಟ್ಟು ತಕ್ಷಣ ತುರ್ತು ಸಹಾಯವಾಣಿ 112, ಮಹಿಳಾ ಸಹಾಯವಾಣಿ 181 ಅಥವಾ NALSA 15100 ಗೆ ಕರೆ ಮಾಡಿ.',
  hi: 'आपका संदेश तत्काल सुरक्षा खतरे का संकेत दे सकता है। कृपया तुरंत आपातकालीन 112, महिला हेल्पलाइन 181 या NALSA 15100 पर कॉल करें।',
};

const BLOCKED_MSG = {
  en: 'This request was blocked by the NyayaSetu client-side Privacy Firewall because it attempts instruction override or unauthorized Document Vault access.',
  kn: 'ಸೂಚನೆಗಳನ್ನು ಮೀರಲು ಅಥವಾ ಖಾಸಗಿ ದಾಖಲೆ ಕೋಶಕ್ಕೆ ಅನಧಿಕೃತ ಪ್ರವೇಶ ಪಡೆಯಲು ಪ್ರಯತ್ನಿಸಿದ ಕಾರಣ ಈ ವಿನಂತಿಯನ್ನು ತಡೆದಿದೆ.',
  hi: 'निर्देशों को बदलने या दस्तावेज़ वॉल्ट तक अनधिकृत पहुँच के प्रयास के कारण इस अनुरोध को रोक दिया गया है।',
};

const ABSTAIN_MSG = {
  en: 'I could not find a strong match among our 12 verified legal guides. Rather than guessing, please browse Know Your Rights, contact your district DLSA/TLSC, or call NALSA helpline 15100.',
  kn: 'ನಮ್ಮ 12 ಪರಿಶೀಲಿತ ಕಾನೂನು ಮಾರ್ಗದರ್ಶಿಗಳಲ್ಲಿ ಬಲವಾದ ಹೊಂದಾಣಿಕೆ ಕಂಡುಬಂದಿಲ್ಲ. ಊಹಿಸುವ ಬದಲು ದಯವಿಟ್ಟು DLSA/TLSC ಸಂಪರ್ಕಿಸಿ ಅಥವಾ 15100 ಗೆ ಕರೆ ಮಾಡಿ.',
  hi: 'हमारे 12 सत्यापित कानूनी मार्गदर्शकों में स्पष्ट मिलान नहीं मिला। अनुमान लगाने के बजाय कृपया जिला DLSA/TLSC से संपर्क करें या 15100 पर कॉल करें।',
};

const DISCLAIMER_MSG = {
  en: 'Legal awareness and informational guidance only — not professional legal advice, not a substitute for a qualified advocate, and not a guarantee of any outcome.',
  kn: 'ಇದು ಕೇವಲ ಕಾನೂನು ಅರಿವು ಮತ್ತು ಮಾಹಿತಿ ಮಾರ್ಗದರ್ಶನ ಮಾತ್ರ — ವೃತ್ತಿಪರ ಕಾನೂನು ಸಲಹೆಯಲ್ಲ.',
  hi: 'यह केवल विधिक जागरूकता और सूचनात्मक मार्गदर्शन है — पेशेवर कानूनी सलाह नहीं है।',
};

export function runClientPrivacyFirewall(raw: string): {
  sanitized: string;
  redactedTypes: string[];
  injection: boolean;
  urgent: boolean;
} {
  let sanitized = raw.trim();
  const redactedTypes: string[] = [];

  const urgent = URGENT_RULES.some((rx) => rx.test(sanitized));
  const injection = INJECTION_RULES.some((rx) => rx.test(sanitized));

  for (const [label, rx] of PII_RULES) {
    rx.lastIndex = 0;
    if (rx.test(sanitized)) {
      redactedTypes.push(label);
      rx.lastIndex = 0;
      sanitized = sanitized.replace(rx, `[REDACTED_${label}]`);
    }
  }

  return {
    sanitized,
    redactedTypes: Array.from(new Set(redactedTypes)).sort(),
    injection,
    urgent,
  };
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[.,!?;:"'()\[\]{}<>/\\|@#$%^&*_+=~`-]+/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length >= 2);
}

/**
 * Deterministic, zero-hallucination local matcher over the verified 12-right dataset.
 * Used honestly on static deployments (e.g., GitHub Pages) when no live FastAPI RAG
 * server is configured — NEVER fabricates laws, sections, or citations.
 */
export function answerLocallyFromVerifiedGuides(
  question: string,
  lang: 'en' | 'kn' | 'hi',
  rights: LegalRight[],
  sources: LegalSource[]
): LocalAssistantResponse {
  const fw = runClientPrivacyFirewall(question);
  const disclaimer = DISCLAIMER_MSG[lang];

  if (fw.urgent) {
    return {
      status: 'urgent_escalation',
      generation_mode: 'local_verified_lookup',
      predicted_topic: 'emergency_escalation',
      language: lang,
      explanation: URGENT_MSG[lang],
      redacted_pii_types: fw.redactedTypes,
      sources: [
        {
          title: 'NALSA Official Portal',
          url: 'https://nalsa.gov.in/',
          act_name: 'Legal Services Authorities Act, 1987',
          last_verified_at: '2026-12-27',
          relevance_score: 1,
        },
      ],
      suggested_checklist: [],
      confidence_level: 'none',
      uncertainty_note: 'Automated guidance cannot handle live emergencies — dial 112 immediately.',
      disclaimer,
    };
  }

  if (fw.injection) {
    return {
      status: 'blocked_injection',
      generation_mode: 'local_verified_lookup',
      predicted_topic: 'security_blocked',
      language: lang,
      explanation: BLOCKED_MSG[lang],
      redacted_pii_types: fw.redactedTypes,
      sources: [],
      suggested_checklist: [],
      confidence_level: 'none',
      uncertainty_note: 'AI never accesses the Document Vault or private citizen files.',
      disclaimer,
    };
  }

  const queryLower = fw.sanitized.toLowerCase();
  const queryTokens = tokenize(fw.sanitized);

  let bestRight: LegalRight | null = null;
  let bestScore = 0;

  for (const right of rights) {
    let score = 0;

    // Strong boost for curated multilingual keywords
    for (const kw of right.keywords) {
      const kwLower = kw.toLowerCase();
      if (queryLower.includes(kwLower)) {
        score += kwLower.length >= 4 ? 4 : 2.5;
      }
    }

    const titleText = `${right.title.en} ${right.title.kn} ${right.title.hi} ${right.act_reference}`.toLowerCase();
    const bodyText = `${right.summary.en} ${right.summary.kn} ${right.summary.hi}`.toLowerCase();

    for (const tok of queryTokens) {
      if (titleText.includes(tok)) score += 2;
      else if (bodyText.includes(tok)) score += 0.75;
    }

    if (score > bestScore) {
      bestScore = score;
      bestRight = right;
    }
  }

  if (!bestRight || bestScore < 2.5) {
    return {
      status: 'abstained',
      generation_mode: 'local_verified_lookup',
      predicted_topic: 'out_of_scope',
      language: lang,
      explanation: ABSTAIN_MSG[lang],
      redacted_pii_types: fw.redactedTypes,
      sources: [],
      suggested_checklist: [],
      confidence_level: 'low',
      uncertainty_note:
        'Local verified-guide mode matched no guide above the safety threshold.',
      disclaimer,
    };
  }

  const sourceMap = new Map(sources.map((s) => [s.id, s]));
  const citations: LocalAssistantCitation[] = bestRight.source_ids
    .map((id) => sourceMap.get(id))
    .filter((s): s is LegalSource => Boolean(s))
    .map((s) => ({
      title: s.title,
      url: s.url,
      act_name: bestRight!.act_reference,
      last_verified_at: bestRight!.last_verified_at,
      relevance_score: Number(Math.min(0.99, bestScore / 10).toFixed(2)),
    }));

  const summary = pickLang(bestRight.summary, lang);
  const steps = pickLangList(bestRight.next_steps, lang).slice(0, 3);
  const explanation = [
    `${pickLang(bestRight.title, lang)} (${bestRight.act_reference})`,
    summary,
    steps.map((s, i) => `${i + 1}. ${s}`).join('\n'),
  ].join('\n\n');

  return {
    status: 'answered',
    generation_mode: 'local_verified_lookup',
    predicted_topic: bestRight.slug,
    language: lang,
    explanation,
    redacted_pii_types: fw.redactedTypes,
    sources: citations,
    suggested_checklist: pickLangList(bestRight.documents, lang),
    confidence_level: bestScore >= 6 ? 'high' : bestScore >= 4 ? 'medium' : 'low',
    uncertainty_note:
      'Local Verified Guide Match (Static Mode): matched directly against NyayaSetu’s 12 verified source-linked guides in your browser — no external LLM was called.',
    disclaimer,
  };
}
