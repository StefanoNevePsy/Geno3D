import { DEFAULT_PHASES, LINK_TYPES, PIECE_COLORS, PIECE_SHAPES, PIECE_SIZES } from '../constants.js';

const text = value => value == null || typeof value === 'string';
const id = value => typeof value === 'string' && value.trim().length > 0;
const known = (list, value) => list.some(item => item.id === value);

function validPhase(phase) {
  if (!Array.isArray(phase?.pieces) || !Array.isArray(phase.links ?? [])) return false;
  const ids = new Set();
  for (const piece of phase.pieces) {
    if (!id(piece?.id) || ids.has(piece.id) ||
        ![piece.name, piece.role, piece.notes].every(text) ||
        !known(PIECE_COLORS, piece.color) || !known(PIECE_SHAPES, piece.shape) ||
        !known(PIECE_SIZES, piece.size) ||
        ![piece.x, piece.z, piece.y ?? 0, piece.rotationX ?? 0, piece.rotationY ?? 0, piece.rotationZ ?? 0].every(Number.isFinite)) return false;
    ids.add(piece.id);
  }
  const linkIds = new Set();
  for (const link of phase.links ?? []) {
    if (!id(link?.id) || linkIds.has(link.id) || !known(LINK_TYPES, link.type) ||
        !ids.has(link.sourceId) || !ids.has(link.targetId) || link.sourceId === link.targetId) return false;
    linkIds.add(link.id);
  }
  return true;
}

export function validRecord(record) {
  const phases = record?.phasesData;
  return phases && [record.patientName, record.sessionTitle, record.sessionNotes, record.updatedAt].every(text) &&
    DEFAULT_PHASES.some(key => phases[key.id]) &&
    DEFAULT_PHASES.every(key => !(key.id in phases) || validPhase(phases[key.id]));
}

export function validArchive(data) {
  return Array.isArray(data?.records) && data.records.length > 0 &&
    data.records.every(record => id(record?.id) && validRecord(record)) &&
    new Set(data.records.map(record => record.id)).size === data.records.length;
}

// Preserve existing sessions even when restoring a backup from the same browser.
export function mergeBackup(archive, backup) {
  const existing = new Set(archive.records.map(record => record.id));
  const mapped = new Map();
  const records = backup.records.map(record => {
    const copy = existing.has(record.id);
    const next = copy ? crypto.randomUUID() : record.id;
    mapped.set(record.id, next);
    return { ...record, id: next, sessionTitle: copy ? (record.sessionTitle || 'Seduta') + ' (copia)' : record.sessionTitle };
  });
  return { records: [...records, ...archive.records], activeRecordId: mapped.get(backup.activeRecordId) ?? records[0].id };
}
