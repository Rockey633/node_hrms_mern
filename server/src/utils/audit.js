import { AuditLog } from '../models/Governance.js';

export async function logAudit({
  actor = null,
  action,
  entityType,
  entityId = '',
  company = null,
  beforeData = null,
  afterData = null,
  req = null,
}) {
  try {
    let ip = '';
    if (req) {
      const xf = req.headers['x-forwarded-for'];
      ip = xf ? String(xf).split(',')[0].trim() : req.ip || '';
    }
    await AuditLog.create({
      company: company?._id || company || actor?.company || null,
      actor: actor?._id || null,
      actor_username: actor?.username || 'system',
      action,
      entity_type: entityType,
      entity_id: String(entityId || ''),
      before_json: beforeData ? JSON.stringify(beforeData) : '',
      after_json: afterData ? JSON.stringify(afterData) : '',
      ip_address: ip,
    });
  } catch {
    // non-fatal audit write
  }
}
