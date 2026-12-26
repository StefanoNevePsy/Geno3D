import test from 'node:test';
import assert from 'node:assert/strict';
import { validArchive, validRecord, mergeBackup } from '../src/utils/archive.js';
import { INITIAL_PIECES, INITIAL_LINKS } from '../src/constants.js';

const record = {
  id: 'demo',
  phasesData: { presente: { pieces: INITIAL_PIECES, links: INITIAL_LINKS } }
};
const archive = { records: [record], activeRecordId: record.id };

test('Accetta gli esempi e le schede con una sola fase', () => {
  assert.ok(validArchive(archive));
  assert.ok(validRecord({ phasesData: { futuro: { pieces: [] } } }));
});

test('Rifiuta schede duplicate, riferimenti mancanti e coordinate non valide', () => {
  assert.equal(validArchive({ records: [record, record] }), false);
  const invalid = structuredClone(record);
  invalid.phasesData.presente.pieces[0].x = Infinity;
  assert.equal(validRecord(invalid), false);
  invalid.phasesData.presente.pieces.shift();
  assert.equal(validRecord(invalid), false);
});

test('Ripristina una copia indipendente senza sovrascrivere la scheda originale', () => {
  const other = { ...record, id: 'other' };
  const result = mergeBackup(archive, { records: [other, structuredClone(record)], activeRecordId: 'demo' });
  assert.equal(result.records.length, 3);
  assert.equal(result.records[2], record);
  assert.notEqual(result.activeRecordId, record.id);
  assert.equal(result.activeRecordId, result.records[1].id);
  assert.match(result.records[1].sessionTitle, /copia/);
  assert.ok(validArchive(result));
});
