import { Schema, model } from 'mongoose';

const LocalizedTextSchema = new Schema(
  {
    en: { type: String, required: true, trim: true },
    kn: { type: String, required: true, trim: true },
    hi: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const LocalizedListSchema = new Schema(
  {
    en: { type: [String], default: [] },
    kn: { type: [String], default: [] },
    hi: { type: [String], default: [] },
  },
  { _id: false }
);

// 1. Official Legal Sources
const LegalSourceSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    authority: { type: String, required: true },
    title: { type: String, required: true },
    url: { type: String, required: true, unique: true },
    last_verified_at: { type: String, required: true },
    verification_status: {
      type: String,
      enum: ['verified_portal_root', 'verified', 'needs_verification'],
      default: 'needs_verification',
    },
  },
  { timestamps: true, collection: 'legal_sources' }
);

// 2. Districts
const DistrictSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    state_code: { type: String, required: true, index: true },
    state_name: { type: LocalizedTextSchema, required: true },
    name: { type: LocalizedTextSchema, required: true },
    active_phase: {
      type: String,
      enum: ['initial_focus', 'planned_expansion'],
      default: 'planned_expansion',
    },
    taluks: [
      {
        code: { type: String, required: true },
        name: { type: LocalizedTextSchema, required: true },
      },
    ],
  },
  { timestamps: true, collection: 'districts' }
);
DistrictSchema.index({ state_code: 1, code: 1 }, { unique: true });

// 3. Legal Rights
const LegalRightSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    number: { type: String, required: true },
    act_reference: { type: String, required: true },
    provisions: { type: [String], default: [] },
    source_ids: { type: [String], required: true },
    verification_status: {
      type: String,
      enum: ['verified_baseline', 'verified', 'needs_verification'],
      default: 'needs_verification',
      index: true,
    },
    last_verified_at: { type: String, required: true },
    keywords: { type: [String], default: [] },
    title: { type: LocalizedTextSchema, required: true },
    summary: { type: LocalizedTextSchema, required: true },
    applies_to: { type: LocalizedTextSchema, required: true },
    when_relevant: { type: LocalizedTextSchema, required: true },
    examples: { type: LocalizedListSchema, required: true },
    next_steps: { type: LocalizedListSchema, required: true },
    documents: { type: LocalizedListSchema, required: true },
  },
  { timestamps: true, collection: 'legal_rights' }
);

// 4. Legal Aid Offices
const LegalAidOfficeSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    institution_type: {
      type: String,
      enum: ['NALSA', 'KSLSA', 'DLSA', 'TLSC', 'LOK_ADALAT'],
      required: true,
      index: true,
    },
    state_code: { type: String, required: true },
    district_code: { type: String, required: true, index: true },
    taluk_code: { type: String, default: null },
    name: { type: LocalizedTextSchema, required: true },
    coverage_note: { type: LocalizedTextSchema, required: true },
    helpline: { type: String, default: null },
    address: { type: String, default: null },
    phone: { type: String, default: null },
    email: { type: String, default: null },
    timings: { type: String, default: null },
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    source_id: { type: String, required: true },
    verification_status: {
      type: String,
      enum: ['verified_portal_root', 'verified', 'needs_verification'],
      default: 'needs_verification',
      index: true,
    },
    last_verified_at: { type: String, default: null },
    verification_note: { type: LocalizedTextSchema, required: true },
  },
  { timestamps: true, collection: 'legal_aid_contacts' }
);
LegalAidOfficeSchema.index({ state_code: 1, district_code: 1, institution_type: 1 });

// 5. Problem Categories (Guided Navigator)
const ProblemCategorySchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    label: { type: LocalizedTextSchema, required: true },
    right_slugs: { type: [String], required: true },
    urgent_safety_flag: { type: Boolean, default: false },
    questions: [
      {
        id: { type: String, required: true },
        prompt: { type: LocalizedTextSchema, required: true },
      },
    ],
  },
  { timestamps: true, collection: 'problem_categories' }
);

// 6. FAQs
const FaqSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    right_slug: { type: String, required: true, index: true },
    question: { type: LocalizedTextSchema, required: true },
    answer: { type: LocalizedTextSchema, required: true },
    source_ids: { type: [String], required: true },
    verification_status: {
      type: String,
      enum: ['verified', 'needs_verification'],
      default: 'needs_verification',
    },
    last_verified_at: { type: String, default: null },
  },
  { timestamps: true, collection: 'frequently_asked_questions' }
);

// 7. Anonymous Ephemeral Guided Help Sessions (24h TTL auto-delete)
const GuidedHelpSessionSchema = new Schema(
  {
    session_hash: { type: String, required: true, unique: true },
    category_id: { type: String, required: true },
    district_code: { type: String, default: null },
    expires_at: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true, collection: 'guided_help_sessions' }
);
GuidedHelpSessionSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

// 8. Roles & Users (Zero-Trust Admin / Optional Vault Users)
const RoleSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      enum: [
        'citizen_vault',
        'content_editor',
        'verifier',
        'security_admin',
        'super_admin',
      ],
    },
    description: { type: String, required: true },
    permissions: { type: [String], default: [] },
  },
  { timestamps: true, collection: 'roles' }
);

const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true, select: false },
    roles: {
      type: [String],
      enum: [
        'citizen_vault',
        'content_editor',
        'verifier',
        'security_admin',
        'super_admin',
      ],
      default: ['citizen_vault'],
    },
    is_active: { type: Boolean, default: true },
    mfa_enabled: { type: Boolean, default: false },
    // Stored envelope-encrypted (JSON string of encrypted TOTP secret), hidden by default
    mfa_secret_enc: { type: String, default: null, select: false },
    mfa_pending_secret_enc: { type: String, default: null, select: false },
    failed_login_count: { type: Number, default: 0 },
    locked_until: { type: Date, default: null },
    password_changed_at: { type: Date, default: () => new Date() },
  },
  { timestamps: true, collection: 'users' }
);

// 9. Security Events, Audit Logs & Admin Activity (Zero PII, Append-Only Design)
const SecurityEventSchema = new Schema(
  {
    event_type: {
      type: String,
      enum: [
        'login_failed',
        'unauthorized_access',
        'rate_limit_hit',
        'pii_redacted',
        'prompt_injection_blocked',
        'malware_detected',
      ],
      required: true,
      index: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
      index: true,
    },
    route: { type: String, required: true },
    ip_hash: { type: String, required: true },
    note: { type: String, default: '' },
  },
  { timestamps: true, collection: 'security_events' }
);

const AuditLogSchema = new Schema(
  {
    actor_id: { type: String, required: true, index: true },
    action: { type: String, required: true },
    target_collection: { type: String, required: true },
    target_id: { type: String, required: true },
    outcome: { type: String, enum: ['success', 'denied', 'error'], required: true },
    ip_hash: { type: String, required: true },
  },
  { timestamps: true, collection: 'audit_logs' }
);

const AdminActivitySchema = new Schema(
  {
    actor_id: { type: String, required: true },
    target_collection: { type: String, required: true },
    target_id: { type: String, required: true },
    summary: { type: String, required: true },
    justification: { type: String, default: '' },
  },
  { timestamps: true, collection: 'admin_activity' }
);

export const LegalSourceModel = model('LegalSource', LegalSourceSchema);
export const DistrictModel = model('District', DistrictSchema);
export const LegalRightModel = model('LegalRight', LegalRightSchema);
export const LegalAidOfficeModel = model('LegalAidOffice', LegalAidOfficeSchema);
export const ProblemCategoryModel = model('ProblemCategory', ProblemCategorySchema);
export const FaqModel = model('Faq', FaqSchema);
export const GuidedHelpSessionModel = model('GuidedHelpSession', GuidedHelpSessionSchema);
export const RoleModel = model('Role', RoleSchema);
export const UserModel = model('User', UserSchema);
export const SecurityEventModel = model('SecurityEvent', SecurityEventSchema);
export const AuditLogModel = model('AuditLog', AuditLogSchema);
export const AdminActivityModel = model('AdminActivity', AdminActivitySchema);
