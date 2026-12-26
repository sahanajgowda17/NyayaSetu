import { Router } from 'express';
import { isDatabaseConnected } from '../config/db.js';
import {
  DistrictModel,
  FaqModel,
  LegalAidOfficeModel,
  LegalRightModel,
  LegalSourceModel,
  ProblemCategoryModel,
} from '../models/index.js';

export const publicRouter = Router();

publicRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'nyayasetu-api',
    database: isDatabaseConnected() ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

function ensureDb(res: import('express').Response): boolean {
  if (!isDatabaseConnected()) {
    res.status(503).json({
      error: 'Database is not connected yet. Configure MONGODB_URI in backend/.env.',
    });
    return false;
  }
  return true;
}

publicRouter.get('/sources', async (_req, res, next) => {
  try {
    if (!ensureDb(res)) return;
    const sources = await LegalSourceModel.find().select('-__v').lean();
    res.json({ data: sources });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/districts', async (_req, res, next) => {
  try {
    if (!ensureDb(res)) return;
    const districts = await DistrictModel.find().select('-__v').lean();
    res.json({ data: districts });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/rights', async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const rights = await LegalRightModel.find().sort({ number: 1 }).select('-__v').lean();
    const filtered = q
      ? rights.filter((r) =>
          [
            r.title.en,
            r.title.kn,
            r.title.hi,
            r.summary.en,
            r.summary.kn,
            r.summary.hi,
            r.act_reference,
            ...r.keywords,
          ]
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
      : rights;
    res.json({ data: filtered });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/rights/:slug', async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;
    const slug = String(req.params.slug).trim().toLowerCase();
    if (!/^[a-z0-9-]+$/.test(slug)) {
      res.status(400).json({ error: 'Invalid right identifier' });
      return;
    }
    const right = await LegalRightModel.findOne({ slug }).select('-__v').lean();
    if (!right) {
      res.status(404).json({ error: 'Legal right not found' });
      return;
    }
    res.json({ data: right });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/legal-aid', async (req, res, next) => {
  try {
    if (!ensureDb(res)) return;
    const filter: Record<string, unknown> = {};
    const district = typeof req.query.district === 'string' ? req.query.district.trim() : '';
    const type = typeof req.query.type === 'string' ? req.query.type.trim().toUpperCase() : '';
    if (district && district !== 'ALL') {
      filter.$or = [{ district_code: 'ALL' }, { district_code: district }];
    }
    if (
      type &&
      ['NALSA', 'KSLSA', 'DLSA', 'TLSC', 'LOK_ADALAT'].includes(type)
    ) {
      filter.institution_type = type;
    }
    const offices = await LegalAidOfficeModel.find(filter).select('-__v').lean();
    res.json({ data: offices });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/navigator/categories', async (_req, res, next) => {
  try {
    if (!ensureDb(res)) return;
    const categories = await ProblemCategoryModel.find().select('-__v').lean();
    res.json({ data: categories });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/faqs', async (_req, res, next) => {
  try {
    if (!ensureDb(res)) return;
    const faqs = await FaqModel.find({ verification_status: 'verified' })
      .select('-__v')
      .lean();
    res.json({ data: faqs });
  } catch (err) {
    next(err);
  }
});
