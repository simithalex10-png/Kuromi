'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Vault = require('../js/save-vault.js');

function makeStorage(initial = {}, options = {}) {
  const values = new Map(Object.entries(initial));
  let writes = 0;
  return {
    get length() { return values.size; },
    key(index) { return [...values.keys()][index] ?? null; },
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) {
      writes++;
      if (options.failWriteAt === writes) throw new Error('quota exceeded');
      values.set(String(key), String(value));
    },
    removeItem(key) { values.delete(key); },
    snapshot() { return Object.fromEntries(values); }
  };
}

test('exporta somente chaves permitidas e inclui prefixos dinâmicos', () => {
  const storage = makeStorage({ sanrioLifeCore_v2: '{"coins":42}', memoryBestKuromiHard: '18', randomPrivateToken: 'não exportar' });
  const data = Vault.parseAndValidate(Vault.exportSave(storage));
  assert.deepEqual(data.entries, { sanrioLifeCore_v2: '{"coins":42}', memoryBestKuromiHard: '18' });
  assert.equal(Vault.isAllowedKey('randomPrivateToken'), false);
});

test('valida formato, versão, JSON e valores antes de importar', () => {
  const storage = makeStorage({ sanrioLifeCore_v2: 'preservar' });
  assert.throws(() => Vault.importSave(storage, '{'), /JSON inválido/);
  assert.throws(() => Vault.importSave(storage, JSON.stringify({ format: 'outro', version: 1, entries: { sanrioLifeCore_v2: 'x' } })), /Formato não reconhecido/);
  assert.throws(() => Vault.importSave(storage, JSON.stringify({ format: Vault.FORMAT, version: 99, entries: { sanrioLifeCore_v2: 'x' } })), /Versão de save não suportada/);
  assert.throws(() => Vault.importSave(storage, JSON.stringify({ format: Vault.FORMAT, version: 1, entries: { sanrioLifeCore_v2: 42 } })), /Valor inválido/);
  assert.equal(storage.getItem('sanrioLifeCore_v2'), 'preservar');
});

test('importa um snapshot completo e remove chaves permitidas ausentes no backup', () => {
  const original = makeStorage({ sanrioLifeCore_v2: '{"coins":90}', sanrioWorldSave: '{"level":3}', memoryBestEasy: '12', unrelated: 'keep' });
  const backup = Vault.exportSave(original);
  const current = makeStorage({ sanrioLifeCore_v2: '{"coins":2}', sanrioWorldSave: '{"level":99}', sanrioArcadeSave: '{"score":100}', memoryBestHard: '44', unrelated: 'keep' });
  const result = Vault.importSave(current, backup);
  assert.equal(current.getItem('sanrioLifeCore_v2'), '{"coins":90}');
  assert.equal(current.getItem('sanrioWorldSave'), '{"level":3}');
  assert.equal(current.getItem('sanrioArcadeSave'), null);
  assert.equal(current.getItem('memoryBestHard'), null);
  assert.equal(current.getItem('memoryBestEasy'), '12');
  assert.equal(current.getItem('unrelated'), 'keep');
  assert.ok(result.backup);
  assert.equal(result.imported.length, 3);
});

test('recusa exportação acima do limite sem produzir arquivo incompleto', () => {
  const storage = makeStorage({ sanrioLifeCore_v2: 'x'.repeat(Vault.MAX_BYTES) });
  assert.throws(() => Vault.exportSave(storage), /Save muito grande/);
});

test('rollback restaura as chaves anteriores após falha parcial de cota', () => {
  const before = { sanrioLifeCore_v2: '{"coins":90}', sanrioWorldSave: '{"level":2}', memoryBestEasy: '7', unrelated: 'não tocar' };
  const storage = makeStorage(before, { failWriteAt: 2 });
  const incoming = JSON.stringify({
    format: Vault.FORMAT, version: Vault.VERSION, exportedAt: new Date().toISOString(),
    entries: { sanrioLifeCore_v2: '{"coins":1}', sanrioArcadeSave: '{"score":1}' }
  });
  assert.throws(() => Vault.importSave(storage, incoming), /Estado anterior restaurado/);
  assert.deepEqual(storage.snapshot(), before);
});

test('permite backup vazio de um perfil novo e restaura o estado vazio', () => {
  const emptyBackup = Vault.exportSave(makeStorage({ unrelated: 'não exportar' }));
  const storage = makeStorage({ sanrioLifeCore_v2: 'progresso', sanrioWorldSave: 'mundo' });
  const result = Vault.importSave(storage, emptyBackup);
  assert.deepEqual(result.imported, []);
  assert.equal(storage.getItem('sanrioLifeCore_v2'), null);
  assert.equal(storage.getItem('sanrioWorldSave'), null);
  assert.equal(storage.getItem('unrelated'), null);
});


test('recusa conteúdo JSON corrompido em chaves estruturadas antes de alterar o perfil', () => {
  const storage = makeStorage({ sanrioLifeCore_v2: '{"coins":12}' });
  const bad = JSON.stringify({ format: Vault.FORMAT, version: Vault.VERSION, entries: { sanrioLifeCore_v2: '{corrompido' } });
  assert.throws(() => Vault.importSave(storage, bad), /Conteúdo JSON corrompido/);
  assert.equal(storage.getItem('sanrioLifeCore_v2'), '{"coins":12}');
});

test('usa FileReader quando File.text não está disponível', async () => {
  class FakeReader {
    readAsText(file) { this.result = file.contents; this.onload(); }
  }
  const result = await Vault.readFile({ contents: '{"ok":true}' }, { FileReader: FakeReader });
  assert.equal(result, '{"ok":true}');
});
