// Stockage local : état dans localStorage, fichiers joints des fiches dans IndexedDB.
(function () {
  const KEY = 'ecos.state.v1';

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { console.error('[ecos] état illisible, repli sur un état vide', e); }
    return ECOS_LOGIC.emptyState();
  }

  function save(state) { localStorage.setItem(KEY, JSON.stringify(state)); }

  let dbp;
  function db() {
    return dbp = dbp || new Promise((ok, ko) => {
      const r = indexedDB.open('ecos', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' });
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
  }

  async function tx(mode, fn) {
    const d = await db();
    return new Promise((ok, ko) => {
      const t = d.transaction('files', mode);
      const res = fn(t.objectStore('files'));
      t.oncomplete = () => ok(res && 'result' in res ? res.result : undefined);
      t.onerror = () => ko(t.error);
    });
  }

  async function putFile(blob, nom) {
    const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    await tx('readwrite', s => s.put({ id, nom, type: blob.type, blob }));
    return id;
  }
  const getFile = id => tx('readonly', s => s.get(id)).then(f => f && f.blob);
  const deleteFile = id => tx('readwrite', s => s.delete(id));
  const allFiles = () => tx('readonly', s => s.getAll());
  const replaceFiles = files => tx('readwrite', s => { s.clear(); files.forEach(f => s.put(f)); });

  window.ECOS_STORE = { load, save, putFile, getFile, deleteFile, allFiles, replaceFiles };
})();
