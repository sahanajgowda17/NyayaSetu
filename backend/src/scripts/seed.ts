import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { hashPassword } from '../utils/security.js';
import {
  DistrictModel,
  LegalAidOfficeModel,
  LegalRightModel,
  LegalSourceModel,
  ProblemCategoryModel,
  RoleModel,
  UserModel,
} from '../models/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const seedDir = resolve(__dirname, '..', '..', '..', 'data', 'verified-seed');

function readJson<T>(fileName: string): T {
  return JSON.parse(readFileSync(resolve(seedDir, fileName), 'utf8')) as T;
}

const DEFAULT_ROLES = [
  {
    name: 'citizen_vault',
    description: 'Opt-in citizen accessing only their own encrypted vault files.',
    permissions: ['vault:own:read', 'vault:own:write', 'vault:own:share'],
  },
  {
    name: 'content_editor',
    description: 'Drafts and updates public legal rights awareness content and FAQs.',
    permissions: ['rights:write', 'faqs:write'],
  },
  {
    name: 'verifier',
    description: 'Verifies official sources and legal aid office contacts with audit log.',
    permissions: ['legal_aid:verify', 'sources:verify'],
  },
  {
    name: 'security_admin',
    description: 'Reviews redacted security events and audit trails (NO private document access).',
    permissions: ['security_events:read', 'audit_logs:read'],
  },
  {
    name: 'super_admin',
    description: 'Manages authorized roles and public platform configuration (NO private vault read).',
    permissions: ['*'],
  },
];

async function runSeed() {
  if (!env.MONGODB_URI) {
    console.error('[seed] Set MONGODB_URI in backend/.env before running seed.');
    process.exit(1);
  }

  await mongoose.connect(env.MONGODB_URI);
  console.log('[seed] Connected to MongoDB.');

  const sources = readJson<Array<Record<string, unknown>>>('legal-sources.json');
  const districts = readJson<Array<Record<string, unknown>>>('districts.karnataka.json');
  const rights = readJson<Array<Record<string, unknown>>>('legal-rights.json');
  const offices = readJson<Array<Record<string, unknown>>>('legal-aid-offices.json');
  const categories = readJson<Array<Record<string, unknown>>>('problem-categories.json');

  for (const role of DEFAULT_ROLES) {
    await RoleModel.updateOne({ name: role.name }, { $set: role }, { upsert: true });
  }
  for (const src of sources) {
    await LegalSourceModel.updateOne({ id: src.id }, { $set: src }, { upsert: true });
  }
  for (const dist of districts) {
    await DistrictModel.updateOne({ code: dist.code }, { $set: dist }, { upsert: true });
  }
  for (const right of rights) {
    await LegalRightModel.updateOne({ slug: right.slug }, { $set: right }, { upsert: true });
  }
  for (const office of offices) {
    await LegalAidOfficeModel.updateOne({ id: office.id }, { $set: office }, { upsert: true });
  }
  for (const cat of categories) {
    await ProblemCategoryModel.updateOne({ id: cat.id }, { $set: cat }, { upsert: true });
  }

  if (env.BOOTSTRAP_ADMIN_EMAIL && env.BOOTSTRAP_ADMIN_PASSWORD) {
    const existing = await UserModel.findOne({ email: env.BOOTSTRAP_ADMIN_EMAIL.toLowerCase() });
    if (!existing) {
      const passwordHash = await hashPassword(env.BOOTSTRAP_ADMIN_PASSWORD);
      await UserModel.create({
        email: env.BOOTSTRAP_ADMIN_EMAIL.toLowerCase(),
        password_hash: passwordHash,
        roles: ['super_admin', 'verifier', 'content_editor', 'security_admin'],
      });
      console.log(`[seed] Created bootstrap admin: ${env.BOOTSTRAP_ADMIN_EMAIL}`);
    } else {
      console.log('[seed] Bootstrap admin already exists; skipped.');
    }
  } else {
    console.log('[seed] BOOTSTRAP_ADMIN_EMAIL/PASSWORD not set; skipped admin user creation.');
  }

  console.log('[seed] Completed cleanly.');
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
