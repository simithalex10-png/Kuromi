/* Sanrio Life — Save Vault
 * Exporta e restaura o progresso local em um arquivo JSON versionado.
 * Não faz requisições de rede e não depende do framework do jogo.
 */
(function (global) {
  'use strict';
  var FORMAT = 'sanrio-life-save-vault';
  var VERSION = 1;
  var MAX_BYTES = 4 * 1024 * 1024;
  var KEYS = [
    'sanrioLifeCore_v2', 'sanrioLifeCore_v1', 'sanrioWorldSave',
    'sanrioArcadeSave', 'kuromiSavedLooks', 'catchBest', 'gardenBest',
    'findBest', 'bakeryBestScore', 'sanrioVoice', 'sanrioSound',
    'sanrioEcosDaLuaSave', 'sanrioRogRun', 'sanrioRogEndings',
    'sanrioRogLastEnding', 'sanrioExplorationRewards_v1'
  ];
  var KEY_PREFIXES = ['memoryBest'];
  var JSON_KEYS = {
    sanrioLifeCore_v2: 'object', sanrioLifeCore_v1: 'object',
    sanrioWorldSave: 'object', sanrioArcadeSave: 'object',
    kuromiSavedLooks: 'array', sanrioEcosDaLuaSave: 'object',
    sanrioRogEndings: 'array', sanrioExplorationRewards_v1: 'any'
  };

  function isAllowedKey(key) {
    return typeof key === 'string' && (
      KEYS.indexOf(key) !== -1 ||
      KEY_PREFIXES.some(function (prefix) { return key.indexOf(prefix) === 0; })
    );
  }
  function byteLen(value) { return new Blob([value]).size; }
  function collect(storage) {
    var entries = {};
    for (var i = 0; i < storage.length; i++) {
      var key = storage.key(i);
      if (key && isAllowedKey(key)) entries[key] = storage.getItem(key);
    }
    return entries;
  }
  function makePayload(entries, now) {
    return { format: FORMAT, version: VERSION, exportedAt: (now || new Date()).toISOString(), entries: entries };
  }
  function exportSave(storage, now) {
    var json = JSON.stringify(makePayload(collect(storage), now));
    var size = byteLen(json);
    if (size > MAX_BYTES) throw new Error('Save muito grande para exportar (' + size + ' bytes).');
    return json;
  }
  function parseAndValidate(json) {
    if (typeof json !== 'string' || byteLen(json) > MAX_BYTES) throw new Error('Arquivo inválido ou grande demais.');
    var data;
    try { data = JSON.parse(json); } catch (error) { throw new Error('JSON inválido.'); }
    if (!data || data.format !== FORMAT) throw new Error('Formato não reconhecido.');
    if (data.version !== VERSION) throw new Error('Versão de save não suportada: ' + data.version);
    if (!data.entries || typeof data.entries !== 'object' || Array.isArray(data.entries)) throw new Error('Save sem entradas válidas.');
    var clean = {};
    Object.keys(data.entries).forEach(function (key) {
      if (!isAllowedKey(key)) return;
      var value = data.entries[key];
      if (typeof value !== 'string') throw new Error('Valor inválido em ' + key);
      if (Object.prototype.hasOwnProperty.call(JSON_KEYS, key)) {
        var parsed;
        try { parsed = JSON.parse(value); } catch (error) { throw new Error('Conteúdo JSON corrompido em ' + key + '.'); }
        var expected = JSON_KEYS[key];
        if (expected === 'object' && (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))) throw new Error('Estrutura inválida em ' + key + '.');
        if (expected === 'array' && !Array.isArray(parsed)) throw new Error('Estrutura inválida em ' + key + '.');
      }
      clean[key] = value;
    });
    return { exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : null, entries: clean };
  }
  function restoreSnapshot(storage, snapshot) {
    var currentKeys = [];
    for (var i = 0; i < storage.length; i++) {
      var key = storage.key(i);
      if (key && isAllowedKey(key)) currentKeys.push(key);
    }
    currentKeys.forEach(function (key) { storage.removeItem(key); });
    Object.keys(snapshot).forEach(function (key) { storage.setItem(key, snapshot[key]); });
  }
  function importSave(storage, json) {
    var parsed = parseAndValidate(json);
    var previous = collect(storage);
    var backup = JSON.stringify(makePayload(previous));
    try {
      var currentKeys = [];
      for (var i = 0; i < storage.length; i++) {
        var key = storage.key(i);
        if (key && isAllowedKey(key)) currentKeys.push(key);
      }
      currentKeys.forEach(function (key) {
        if (!Object.prototype.hasOwnProperty.call(parsed.entries, key)) storage.removeItem(key);
      });
      Object.keys(parsed.entries).forEach(function (key) { storage.setItem(key, parsed.entries[key]); });
    } catch (error) {
      try { restoreSnapshot(storage, previous); }
      catch (rollbackError) {
        throw new Error('Falha ao importar e o navegador também impediu a restauração automática. Preserve o backup anterior quando disponível. Causa: ' + error.message);
      }
      throw new Error('Falha ao importar. Estado anterior restaurado: ' + error.message);
    }
    return { imported: Object.keys(parsed.entries), backup: backup, exportedAt: parsed.exportedAt };
  }
  function download(storage, doc, filename) {
    var json = exportSave(storage);
    var blob = new Blob([json], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = doc.createElement('a');
    link.href = url;
    link.download = typeof filename === 'string' && /^[a-z0-9._-]+$/i.test(filename) ? filename : 'sanrio-life-save.json';
    link.style.display = 'none';
    (doc.body || doc.documentElement).appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    return json;
  }
  function readFile(file, win) {
    if (file && typeof file.text === 'function') return file.text();
    return new Promise(function (resolve, reject) {
      var Reader = win && win.FileReader;
      if (!Reader && typeof FileReader !== 'undefined') Reader = FileReader;
      if (!Reader) { reject(new Error('Este navegador não consegue ler o arquivo selecionado.')); return; }
      var reader = new Reader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(reader.error || new Error('Falha ao ler o arquivo.')); };
      reader.readAsText(file);
    });
  }
  var api = {
    FORMAT: FORMAT, VERSION: VERSION, MAX_BYTES: MAX_BYTES, KEYS: KEYS.slice(),
    isAllowedKey: isAllowedKey, collect: collect, exportSave: exportSave,
    parseAndValidate: parseAndValidate, importSave: importSave, download: download, readFile: readFile
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SanrioSaveVault = api;
})(typeof window !== 'undefined' ? window : globalThis);
