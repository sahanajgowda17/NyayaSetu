import { Schema, model } from 'mongoose';

const DocumentMetadataSchema = new Schema(
  {
    owner_id: { type: String, required: true, index: true },
    category: {
      type: String,
      enum: [
        'identity',
        'education',
        'employment',
        'property',
        'legal',
        'financial',
        'other',
      ],
      required: true,
    },
    display_name: { type: String, required: true },
    storage_key: { type: String, required: true, unique: true, select: false },
    mime_type: {
      type: String,
      enum: ['application/pdf', 'image/png', 'image/jpeg'],
      required: true,
    },
    byte_size: { type: Number, required: true, min: 1 },
    sha256: { type: String, required: true },
    // Envelope encryption metadata (hidden from default queries via select: false)
    wrapped_dek: { type: String, default: null, select: false },
    dek_iv: { type: String, default: null, select: false },
    dek_tag: { type: String, default: null, select: false },
    content_iv: { type: String, default: null, select: false },
    content_tag: { type: String, default: null, select: false },
    scan_status: {
      type: String,
      enum: ['pending', 'clean', 'quarantined'],
      default: 'pending',
      index: true,
    },
    scan_detail: { type: String, default: '' },
    is_deleted: { type: Boolean, default: false, index: true },
    deleted_at: { type: Date, default: null },
  },
  { timestamps: true, collection: 'document_metadata' }
);
DocumentMetadataSchema.index({ owner_id: 1, is_deleted: 1, createdAt: -1 });

const DocumentPermissionSchema = new Schema(
  {
    document_id: { type: String, required: true, index: true },
    owner_id: { type: String, required: true, index: true },
    recipient_label: { type: String, required: true },
    purpose: { type: String, required: true },
    can_view: { type: Boolean, default: true },
    can_download: { type: Boolean, default: false },
    token_hash: { type: String, required: true, unique: true, select: false },
    expires_at: { type: Date, required: true, index: true },
    revoked_at: { type: Date, default: null },
  },
  { timestamps: true, collection: 'document_permissions' }
);
DocumentPermissionSchema.index({ document_id: 1, owner_id: 1, revoked_at: 1 });

export const DocumentMetadataModel = model('DocumentMetadata', DocumentMetadataSchema);
export const DocumentPermissionModel = model('DocumentPermission', DocumentPermissionSchema);
